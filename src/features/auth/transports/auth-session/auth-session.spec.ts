import {
  Body,
  Controller,
  Get,
  type INestApplication,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticationGuard,
  AuthenticationModule,
  AuthenticationStorage,
  JwtSigner,
  SessionService,
  SignInService,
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
import { authSessionConfig } from './auth-session.config.js';
import { AuthSessionService } from './auth-session.service.js';
import { SessionCookieFullProvider } from './providers/session-cookie-full.provider.js';
import { SessionCookieTokenProvider } from './providers/session-cookie-token.provider.js';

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

  @Post('token')
  write(@CurrentTokenUser() user: TokenUser): TokenUser {
    return user;
  }

  @Get('none')
  none(): string {
    return 'ok';
  }
}

@Controller()
class SignInController {
  constructor(private readonly signInService: SignInService) {}

  @Post('sign-in')
  async signIn(@Body() { userId }: { userId: string }): Promise<void> {
    await this.signInService.signIn(userId);
  }

  @Post('sign-out')
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }
}

describe('Auth session', () => {
  const findById = vi.fn();
  let app: INestApplication<App>;

  const signIn = async (userId = id) => {
    const response = await request(app.getHttpServer())
      .post('/sign-in')
      .send({ userId });
    return response.get('Set-Cookie')![0].split(';')[0];
  };

  const getWithCookies = (path: string, ...cookies: string[]) =>
    request(app.getHttpServer()).get(path).set('Cookie', cookies.join('; '));

  const readSessionToken = async (sessionCookie: string) => {
    const response = await getWithCookies('/token', sessionCookie).expect(200);
    findById.mockClear();
    return response.get('Set-Cookie')![0].split(';')[0];
  };

  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', 'a'.repeat(32));
    const config = authSessionConfig();
    findById.mockReset().mockResolvedValue(admin);
    const moduleFixture = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          globalGuard: false,
          session: config.session,
        }),
      ],
      controllers: [TestController, SignInController],
      providers: [
        AuthCoreService,
        AuthSessionService,
        SessionCookieFullProvider,
        SessionCookieTokenProvider,
        { provide: authSessionConfig.KEY, useValue: config },
        { provide: UsersService, useValue: { findById } },
      ],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
    await app.close();
  });

  it('loads the session once and then reads its token', async () => {
    const session = await signIn();

    const first = await getWithCookies('/token', session).expect(200);
    const setCookie = first.get('Set-Cookie')![0];
    expect(first.body).toEqual({ id, roles: ['admin'] });
    expect(findById).toHaveBeenCalledOnce();
    expect(setCookie).toMatch(
      /^__Host-session-token=[\w.-]+; Max-Age=900; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );

    findById.mockClear();
    const getSession = vi.spyOn(
      app.get(AuthenticationStorage).sessions,
      'getSession',
    );
    const second = await getWithCookies(
      '/token',
      session,
      setCookie.split(';')[0],
    ).expect(200);
    expect(second.body).toEqual({ id, roles: ['admin'] });
    expect(second.get('Set-Cookie')).toBeUndefined();
    expect(findById).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it('loads the session again when its token expires', async () => {
    const session = await signIn();
    const token = await readSessionToken(session);
    findById.mockResolvedValue({ ...admin, roles: [] });

    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 16 * 60 * 1000 });
    const response = await getWithCookies('/token', session, token).expect(200);

    expect(response.body).toEqual({ id, roles: [] });
    expect(response.get('Set-Cookie')).toHaveLength(1);
  });

  it('does not accept the session token where the full user is required', async () => {
    const session = await signIn();
    const token = await readSessionToken(session);
    await app.get(SessionService).revokeAll(id);

    await getWithCookies('/full', session, token).expect(401);
    await getWithCookies('/none', session, token).expect(401);
  });

  it('ignores a session token without its own session cookie', async () => {
    const token = await readSessionToken(await signIn());
    const otherId = '019b5a3c-0000-7000-8000-000000000002';
    findById.mockResolvedValue({ ...admin, id: otherId, roles: [] });
    const otherSession = await signIn(otherId);

    await getWithCookies('/token', token).expect(401);
    const { body } = await getWithCookies('/token', otherSession, token).expect(
      200,
    );
    expect(body).toEqual({ id: otherId, roles: [] });
  });

  it('does not accept an access token as a session token', async () => {
    const session = await signIn();
    const { key } = authSessionConfig().token;
    const accessToken = new JwtSigner({ key, type: 'at+jwt' }).sign(
      { sub: id, roles: ['admin'] },
      { ttl: 60_000 },
    );
    findById.mockClear();

    await getWithCookies(
      '/token',
      session,
      `__Host-session-token=${accessToken}`,
    ).expect(200);
    expect(findById).toHaveBeenCalledOnce();
  });

  it('looks for an unknown session once', async () => {
    const unknown = `__Host-sid=${'a'.repeat(43)}`;
    const getSession = vi.spyOn(
      app.get(AuthenticationStorage).sessions,
      'getSession',
    );

    await getWithCookies('/token', unknown).expect(401);
    expect(getSession).toHaveBeenCalledOnce();
    await getWithCookies('/full', unknown).expect(401);
    expect(getSession).toHaveBeenCalledTimes(2);
  });

  it('accepts a write only from the same origin', async () => {
    const session = await signIn();
    const token = await readSessionToken(session);
    const write = (site: string, origin: string) =>
      request(app.getHttpServer())
        .post('/token')
        .set('Cookie', `${session}; ${token}`)
        .set('Sec-Fetch-Site', site)
        .set('Origin', origin);

    await write('same-origin', 'https://app.example').expect(201);
    expect(findById).not.toHaveBeenCalled();
    await write('cross-site', 'https://attacker.example').expect(401);
    await write('same-site', 'https://other.example').expect(401);
  });

  it('signs the browser out of both modes', async () => {
    const session = await signIn();
    const token = await readSessionToken(session);

    const response = await request(app.getHttpServer())
      .post('/sign-out')
      .set('Cookie', `${session}; ${token}`);

    expect(response.get('Set-Cookie')![0]).toMatch(/^__Host-sid=; Max-Age=0/);
    await getWithCookies('/token', token).expect(401);
  });

  it.each(['/token', '/full', '/none'])(
    'requires credentials for %s',
    async (path) => {
      await request(app.getHttpServer()).get(path).expect(401);
    },
  );
});
