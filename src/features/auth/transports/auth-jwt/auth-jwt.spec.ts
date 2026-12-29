import {
  Controller,
  Get,
  type INestApplication,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticationGuard,
  AuthenticationModule,
  JwtSigner,
  TokenService,
} from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  AuthCoreService,
  CurrentFullUser,
  CurrentTokenUser,
  type TokenUser,
} from '@/features/auth/core/auth-core';
import { UsersService, type UserWithRoles } from '@/features/users';
import { authJwtConfig } from './auth-jwt.config.js';
import { AuthJwtService } from './auth-jwt.service.js';
import { JwtBearerFullProvider } from './providers/jwt-bearer-full.provider.js';
import { JwtBearerTokenProvider } from './providers/jwt-bearer-token.provider.js';

const id = '019b5a3c-0000-7000-8000-000000000001';
const admin = { id, firstName: 'Taras', roles: ['admin'] };

@Controller()
@UseGuards(AuthenticationGuard)
class TestController {
  @Get('token')
  token(@CurrentTokenUser() user: TokenUser): TokenUser {
    return user;
  }

  @Get('full')
  full(@CurrentFullUser() user: UserWithRoles): UserWithRoles {
    return user;
  }

  @Get('none')
  none(): string {
    return 'ok';
  }
}

describe('Auth JWT', () => {
  const findById = vi.fn();
  let app: INestApplication<App>;
  let authJwtService: AuthJwtService;

  const get = (path: string, accessToken: string) =>
    request(app.getHttpServer())
      .get(path)
      .auth(accessToken, { type: 'bearer' });

  const issue = async () => {
    const pair = await authJwtService.signIn(id, { method: 'password' });
    findById.mockClear();
    return pair;
  };

  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', 'a'.repeat(32));
    findById.mockReset().mockResolvedValue(admin);
    const moduleFixture = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          globalGuard: false,
          accessToken: authJwtConfig().accessToken,
        }),
      ],
      controllers: [TestController],
      providers: [
        AuthCoreService,
        AuthJwtService,
        JwtBearerFullProvider,
        JwtBearerTokenProvider,
        { provide: UsersService, useValue: { findById } },
      ],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    authJwtService = app.get(AuthJwtService);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  it('reads the token user without loading the user', async () => {
    const { accessToken } = await issue();

    const { body } = await get('/token', accessToken).expect(200);

    expect(body).toEqual({ id, roles: ['admin'] });
    expect(findById).not.toHaveBeenCalled();
  });

  it('loads the full user', async () => {
    const { accessToken } = await issue();

    const { body } = await get('/full', accessToken).expect(200);

    expect(body).toEqual(admin);
    expect(findById).toHaveBeenCalledOnce();
  });

  it('loads the user when the method takes none', async () => {
    const { accessToken } = await issue();
    findById.mockResolvedValue(undefined);

    await get('/none', accessToken).expect(401);
  });

  it('rejects a token without roles only for the token user', async () => {
    const { accessToken } = await app.get(TokenService).issue(id);

    await get('/token', accessToken).expect(401);
    await get('/full', accessToken).expect(200);
  });

  it('reads the roles again on refresh', async () => {
    const { refreshToken } = await issue();
    findById.mockResolvedValue({ ...admin, roles: [] });

    const { accessToken } = await authJwtService.refresh(refreshToken);

    const { body } = await get('/token', accessToken).expect(200);
    expect(body).toEqual({ id, roles: [] });
  });

  it('refuses to refresh the tokens of a deleted user', async () => {
    const { refreshToken } = await issue();
    findById.mockResolvedValue(undefined);

    await expect(authJwtService.refresh(refreshToken)).rejects.toThrow(
      'Unauthorized',
    );
  });

  it('does not accept a session token as an access token', async () => {
    const { key } = authJwtConfig().accessToken;
    const sessionToken = new JwtSigner({ key, type: 'session+jwt' }).sign(
      { sub: id, roles: ['admin'] },
      { ttl: 60_000 },
    );

    await get('/token', sessionToken).expect(401);
    await get('/full', sessionToken).expect(401);
  });

  it.each(['/token', '/full', '/none'])(
    'requires credentials for %s',
    async (path) => {
      await request(app.getHttpServer()).get(path).expect(401);
      await get(path, 'invalid').expect(401);
    },
  );
});
