import { Controller, Get, type INestApplication, UseGuards } from '@nestjs/common';
import { AuthenticationGuard, AuthenticationModule, JwtSigner, TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthCoreService, CurrentUser, CurrentUserClaims, type UserClaims } from '@/features/auth/core/auth-core';
import { UsersService, type UserWithRoles } from '@/features/users';
import { authBearerConfig } from './auth-bearer.config.js';
import { AuthBearerService } from './auth-bearer.service.js';
import { BearerUserProvider } from './providers/bearer-user.provider.js';
import { BearerUserClaimsProvider } from './providers/bearer-user-claims.provider.js';

const id = '019b5a3c-0000-7000-8000-000000000001';
const admin = { id, firstName: 'Taras', roles: ['admin'] };

@Controller()
@UseGuards(AuthenticationGuard)
class TestController {
  @Get('token')
  token(@CurrentUserClaims() user: UserClaims): UserClaims {
    return user;
  }

  @Get('full')
  full(@CurrentUser() user: UserWithRoles): UserWithRoles {
    return user;
  }

  @Get('none')
  none(): string {
    return 'ok';
  }
}

describe('Auth bearer', () => {
  const findById = vi.fn();
  let app: INestApplication<App>;
  let authBearerService: AuthBearerService;

  const get = (path: string, accessToken: string) =>
    request(app.getHttpServer()).get(path).auth(accessToken, { type: 'bearer' });

  const issue = async () => {
    const pair = await authBearerService.signIn(id, { method: 'password' });
    findById.mockClear();
    return pair;
  };

  beforeEach(async () => {
    vi.stubEnv('AUTH_JWT_SECRET', 'a'.repeat(32));
    findById.mockReset().mockResolvedValue(admin);
    const moduleFixture = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          globalGuard: false,
          accessToken: authBearerConfig().accessToken,
        }),
      ],
      controllers: [TestController],
      providers: [
        AuthCoreService,
        AuthBearerService,
        BearerUserProvider,
        BearerUserClaimsProvider,
        { provide: UsersService, useValue: { findById } },
      ],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    authBearerService = app.get(AuthBearerService);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  it('reads the user claims without loading the user', async () => {
    const { accessToken } = await issue();

    const { body } = await get('/token', accessToken).expect(200);

    expect(body).toEqual({ id, roles: ['admin'] });
    expect(findById).not.toHaveBeenCalled();
  });

  it('loads the user', async () => {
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

  it('rejects a token without roles only for the user claims', async () => {
    const { accessToken } = await app.get(TokenService).issue(id);

    await get('/token', accessToken).expect(401);
    await get('/full', accessToken).expect(200);
  });

  it('reads the roles again on refresh', async () => {
    const { refreshToken } = await issue();
    findById.mockResolvedValue({ ...admin, roles: [] });

    const { accessToken } = await authBearerService.refresh(refreshToken);

    const { body } = await get('/token', accessToken).expect(200);
    expect(body).toEqual({ id, roles: [] });
  });

  it('refuses to refresh the tokens of a deleted user', async () => {
    const { refreshToken } = await issue();
    findById.mockResolvedValue(undefined);

    await expect(authBearerService.refresh(refreshToken)).rejects.toThrow('Unauthorized');
  });

  it('does not accept a session token as an access token', async () => {
    const { key } = authBearerConfig().accessToken;
    const sessionToken = new JwtSigner({ key, type: 'session+jwt' }).sign(
      { sub: id, roles: ['admin'] },
      { ttl: 60_000 },
    );

    await get('/token', sessionToken).expect(401);
    await get('/full', sessionToken).expect(401);
  });

  it.each(['/token', '/full', '/none'])('requires credentials for %s', async (path) => {
    await request(app.getHttpServer()).get(path).expect(401);
    await get(path, 'invalid').expect(401);
  });
});
