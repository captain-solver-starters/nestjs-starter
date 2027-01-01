import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { type INestApplication, Module } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { bearerTransport } from '@/features/auth/transports/auth-bearer';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { RolesService, users } from '@/features/users';
import { oidcAccounts } from './entities/oidc-account.entity.js';
import { AuthOidcModule, OidcBridge, OidcIdentityProvider } from './index.js';

const origin = 'https://identity.example.com';

@OidcIdentityProvider(() => ({
  name: 'test',
  config: {
    kind: 'oauth2',
    authorizationEndpoint: `${origin}/authorize`,
    tokenEndpoint: `${origin}/token`,
    userinfoEndpoint: `${origin}/userinfo`,
    clientId: 'client-id',
    clientSecret: 'client-secret',
    profile: (user, { provider }) => ({
      provider,
      subject: user.subject,
      email: user.email,
      emailVerified: user.emailVerified,
      claims: user,
    }),
  },
  toPersonName: ({ claims }) => ({ firstName: claims.firstName, lastName: claims.lastName }),
  toProviderUserId: ({ claims }) => claims.providerUserId,
}))
@Module({ imports: [AuthOidcModule] })
class TestIdentityModule {}

@OidcIdentityProvider(() => ({
  name: 'other',
  config: {
    kind: 'oauth2',
    authorizationEndpoint: 'https://other.example.com/authorize',
    tokenEndpoint: 'https://other.example.com/token',
    clientId: 'other-client-id',
    clientSecret: 'other-client-secret',
    profile: (_user, { provider }) => ({ provider, subject: 'other', emailVerified: false, claims: {} }),
  },
  toPersonName: () => ({}),
}))
@Module({ imports: [AuthOidcModule] })
class OtherIdentityModule {}

@OidcIdentityProvider(() => ({
  name: 'app-only',
  config: { issuer: 'https://app-only.example.com', clientId: 'client-id', clientSecret: 'client-secret' },
  toPersonName: () => ({}),
}))
@Module({ imports: [AuthOidcModule] })
class AppOnlyIdentityModule {}

@OidcBridge({ provider: 'test', transport: 'cookie' })
@Module({ imports: [TestIdentityModule] })
class TestCookieModule {}

@OidcBridge({ provider: 'test', transport: 'bearer' })
@Module({ imports: [TestIdentityModule] })
class TestBearerModule {}

@OidcBridge({ provider: 'other', transport: 'cookie' })
@Module({ imports: [OtherIdentityModule] })
class OtherCookieModule {}

@OidcBridge({ provider: 'app-only', transport: 'bearer' })
@Module({ imports: [AppOnlyIdentityModule] })
class AppOnlyBearerModule {}

describe('Auth OIDC (e2e)', () => {
  const lastName = `${randomUUID()}.auth-oidc.test`;
  const identities = new Map<string, Record<string, unknown>>();
  let app: INestApplication<App>;
  let db: NodePgDatabase;

  const get = (path: string, ...cookies: string[]) =>
    request(app.getHttpServer()).get(path).set('Cookie', cookies.join('; '));

  const createIdentity = (values: Record<string, unknown> = {}) => {
    const subject = randomUUID();
    identities.set(subject, {
      subject,
      firstName: 'Taras',
      lastName,
      email: `${subject}@example.com`,
      emailVerified: true,
      ...values,
    });
    return subject;
  };

  const startLogin = async (query = '', ...cookies: string[]) => {
    const response = await get(`/auth/oidc/test/login${query}`, ...cookies).expect(302);
    const location = new URL(response.get('Location')!);
    return {
      location,
      state: location.searchParams.get('state')!,
      transactionCookie: response.get('Set-Cookie')![0].split(';')[0],
    };
  };

  const finishLogin = (subject: string, state: string, ...cookies: string[]) =>
    get(`/auth/oidc/test/callback?code=${subject}&state=${state}`, ...cookies);

  const signIn = async (subject: string, query = '') => {
    const { state, transactionCookie } = await startLogin(query);
    const response = await finishLogin(subject, state, transactionCookie).expect(302);
    const session = response
      .get('Set-Cookie')!
      .find((cookie) => cookie.startsWith('__Host-sid='))!
      .split(';')[0];
    return { session, location: response.get('Location') };
  };

  const me = async (session: string) => (await get('/auth/me', session).expect(200)).body;

  const findAccount = async (subject: string) => {
    const [account] = await db.select().from(oidcAccounts).where(eq(oidcAccounts.subject, subject));
    return account;
  };

  const expectError = async (callback: request.Test, error: string) => {
    const response = await callback.expect(302);
    expect(response.get('Location')).toBe(`/sign-in?error=${error}`);
    expect(response.get('Set-Cookie')).toBeUndefined();
  };

  const answerAsIdentityProvider = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url === `${origin}/token`) {
      const code = (init!.body as URLSearchParams).get('code');
      if (code === 'outage') {
        return new Response(null, { status: 503 });
      }
      if (code === 'rejected') {
        return Response.json({ error: 'invalid_grant' }, { status: 400 });
      }
      return Response.json({ access_token: code, token_type: 'Bearer' });
    }
    if (url === `${origin}/userinfo`) {
      const subject = new Headers(init!.headers).get('authorization')!.replace('Bearer ', '');
      return Response.json(identities.get(subject));
    }
    throw new Error(`Unexpected request to ${url}`);
  };

  beforeAll(async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AUTH_OIDC_REDIRECT_AFTER_ERROR', '/sign-in');
    vi.spyOn(globalThis, 'fetch').mockImplementation(answerAsIdentityProvider);
    const moduleFixture = await Test.createTestingModule({
      imports: [
        cookieTransport.module,
        bearerTransport.module,
        AuthHandoffModule,
        TestCookieModule,
        TestBearerModule,
        OtherCookieModule,
        AppOnlyBearerModule,
      ],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    db = app.get<NodePgDatabase>(getDrizzleToken('postgres'), { strict: false });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await app?.close();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('sends the browser to the identity provider', async () => {
    const { location } = await startLogin();

    expect(location.origin + location.pathname).toBe(`${origin}/authorize`);
    expect(location.searchParams.get('redirect_uri')).toBe('http://localhost:3000/auth/oidc/test/callback');
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('serves several identity providers with one module', async () => {
    const response = await get('/auth/oidc/other/login').expect(302);

    expect(new URL(response.get('Location')!).origin).toBe('https://other.example.com');
  });

  it('creates an account on the first sign-in and finds it on the next one', async () => {
    const subject = createIdentity();

    const first = await signIn(subject);
    const user = await me(first.session);
    expect(first.location).toBe('/');
    expect(user).toMatchObject({ firstName: 'Taras', lastName, roles: [] });

    const second = await signIn(subject);
    await expect(me(second.session)).resolves.toEqual(user);
  });

  it('creates one user when first sign-ins race', async () => {
    const raceName = `${randomUUID()}.auth-oidc-race.test`;
    const subject = createIdentity({ lastName: raceName });

    try {
      const sessions = await Promise.all([1, 2, 3].map(() => signIn(subject)));
      const ids = await Promise.all(sessions.map(async ({ session }) => (await me(session)).id));

      expect(new Set(ids).size).toBe(1);
      await expect(db.$count(users, eq(users.lastName, raceName))).resolves.toBe(1);
    } finally {
      await db.delete(users).where(eq(users.lastName, raceName));
    }
  });

  it('keeps the verified email up to date', async () => {
    const subject = createIdentity();
    await signIn(subject);
    await expect(findAccount(subject)).resolves.toMatchObject({ email: `${subject}@example.com` });

    identities.set(subject, { ...identities.get(subject), emailVerified: false });
    await signIn(subject);
    await expect(findAccount(subject)).resolves.toMatchObject({ email: null });
  });

  it("saves the user's id at the provider and keeps it when the provider omits it", async () => {
    const subject = createIdentity();
    await signIn(subject);
    await expect(findAccount(subject)).resolves.toMatchObject({ providerUserId: null });

    identities.set(subject, { ...identities.get(subject), providerUserId: 987654321 });
    await signIn(subject);
    await expect(findAccount(subject)).resolves.toMatchObject({ providerUserId: '987654321' });

    identities.set(subject, { ...identities.get(subject), providerUserId: undefined });
    await signIn(subject);
    await expect(findAccount(subject)).resolves.toMatchObject({ providerUserId: '987654321' });
  });

  it('accepts an identity without a usable name', async () => {
    const subject = createIdentity({ firstName: ' ' });

    await expect(me((await signIn(subject)).session)).resolves.toMatchObject({ firstName: null, lastName });
  });

  it('returns only to a path of its own', async () => {
    const subject = createIdentity();

    await expect(signIn(subject, '?redirectTo=/profile')).resolves.toMatchObject({ location: '/profile' });
    await expect(signIn(subject, '?redirectTo=https://attacker.example')).resolves.toMatchObject({ location: '/' });
  });

  it('accepts a callback once and only in the browser that started the login', async () => {
    const subject = createIdentity();
    const { state, transactionCookie } = await startLogin();

    await expectError(finishLogin(subject, state), 'login_expired');
    const response = await finishLogin(subject, state, transactionCookie).expect(302);
    expect(response.get('Location')).toBe('/');
    await expectError(finishLogin(subject, state, transactionCookie), 'login_expired');
  });

  it.each([
    ['error=access_denied', 'access_denied'],
    ['error=server_error', 'login_failed'],
    ['code=rejected', 'login_failed'],
    ['code=outage', 'provider_unavailable'],
  ])('returns the browser with an error after %s', async (query, error) => {
    const { state, transactionCookie } = await startLogin();

    await expectError(get(`/auth/oidc/test/callback?${query}&state=${state}`, transactionCookie), error);
  });

  it('links another identity to the signed-in user', async () => {
    const { session } = await signIn(createIdentity());
    const linked = createIdentity();
    const { state, transactionCookie } = await startLogin('?link=true', session);
    await finishLogin(linked, state, transactionCookie, session).expect(302);

    const user = await me(session);
    await expect(me((await signIn(linked)).session)).resolves.toEqual(user);
  });

  it('does not take over an identity of another user', async () => {
    const taken = createIdentity();
    const owner = await me((await signIn(taken)).session);
    const { session } = await signIn(createIdentity());
    const { state, transactionCookie } = await startLogin('?link=true', session);

    await expectError(finishLogin(taken, state, transactionCookie, session), 'account_refused');
    await expect(findAccount(taken)).resolves.toMatchObject({ userId: owner.id });
  });

  it('requires a signed-in user to link', async () => {
    await get('/auth/oidc/test/login?link=true').expect(401);
  });

  it('rejects invalid input', async () => {
    await get('/auth/oidc/test/login?link=maybe').expect(400);
    await get('/auth/oidc/unknown/login').expect(404);
  });

  describe('from an application', () => {
    const redirectUri = 'com.example.app:/callback';

    const createVerifier = () => {
      const codeVerifier = randomBytes(32).toString('base64url');
      return { codeVerifier, codeChallenge: createHash('sha256').update(codeVerifier).digest('base64url') };
    };

    const startAppLogin = async (codeChallenge: string, ...cookies: string[]) => {
      const query = new URLSearchParams({ redirectUri, codeChallenge, state: 'app-state' });
      const response = await get(`/auth/oidc/test/login/app?${query}`, ...cookies).expect(302);
      return {
        state: new URL(response.get('Location')!).searchParams.get('state')!,
        transactionCookie: response.get('Set-Cookie')![0].split(';')[0],
      };
    };

    const getCode = async (subject: string, codeChallenge: string) => {
      const { state, transactionCookie } = await startAppLogin(codeChallenge);
      const response = await finishLogin(subject, state, transactionCookie).expect(302);
      const location = new URL(response.get('Location')!);
      expect(location.protocol + location.pathname).toBe(redirectUri);
      expect(location.searchParams.get('state')).toBe('app-state');
      expect(response.get('Set-Cookie')).toBeUndefined();
      return location.searchParams.get('code')!;
    };

    const exchange = (code: string, codeVerifier: string) =>
      request(app.getHttpServer()).post('/auth/token/exchange').send({ code, codeVerifier });

    const appMe = async (accessToken: string) =>
      (await request(app.getHttpServer()).get('/auth/me').auth(accessToken, { type: 'bearer' }).expect(200)).body;

    it('returns a code that is exchanged for tokens once', async () => {
      const subject = createIdentity();
      const { codeVerifier, codeChallenge } = createVerifier();
      const code = await getCode(subject, codeChallenge);

      const { body } = await exchange(code, codeVerifier).expect(200);
      await expect(appMe(body.accessToken)).resolves.toMatchObject({ firstName: 'Taras', lastName });
      await exchange(code, codeVerifier).expect(401);
      await request(app.getHttpServer())
        .post('/auth/token/refresh')
        .send({ refreshToken: body.refreshToken })
        .expect(200);
    });

    it('finds the same user as a browser and puts the roles in the token', async () => {
      const subject = createIdentity();
      const user = await me((await signIn(subject)).session);
      await app.get(RolesService, { strict: false }).assign(user.id, 'admin');
      const { codeVerifier, codeChallenge } = createVerifier();

      const { body } = await exchange(await getCode(subject, codeChallenge), codeVerifier).expect(200);
      const claims = JSON.parse(Buffer.from(body.accessToken.split('.')[1], 'base64url').toString());
      expect(claims).toMatchObject({ sub: user.id, roles: ['admin'] });
    });

    it('burns the code after a wrong verifier', async () => {
      const { codeVerifier, codeChallenge } = createVerifier();
      const code = await getCode(createIdentity(), codeChallenge);

      await exchange(code, createVerifier().codeVerifier).expect(401);
      await exchange(code, codeVerifier).expect(401);
    });

    it('leaves the session of the browser alone', async () => {
      const { session } = await signIn(createIdentity());
      const user = await me(session);
      const { state, transactionCookie } = await startAppLogin(createVerifier().codeChallenge, session);
      await finishLogin(createIdentity(), state, transactionCookie, session).expect(302);

      await expect(me(session)).resolves.toEqual(user);
    });

    it.each([
      ['error=access_denied', 'access_denied'],
      ['code=outage', 'provider_unavailable'],
    ])('returns to the application with an error after %s', async (query, error) => {
      const { state, transactionCookie } = await startAppLogin(createVerifier().codeChallenge);
      const response = await get(`/auth/oidc/test/callback?${query}&state=${state}`, transactionCookie).expect(302);

      expect(response.get('Location')).toBe(`${redirectUri}?error=${error}&state=app-state`);
    });

    it('refuses an unknown redirect URI, a bad challenge and invalid input', async () => {
      const { codeChallenge } = createVerifier();
      const start = (query: Record<string, string>) => get(`/auth/oidc/test/login/app?${new URLSearchParams(query)}`);

      await start({ redirectUri: 'https://attacker.example', codeChallenge }).expect(400);
      await start({ redirectUri, codeChallenge: 'plain' }).expect(400);
      await start({ redirectUri }).expect(400);
      await request(app.getHttpServer()).post('/auth/token/exchange').send({ code: 'code' }).expect(400);
    });

    it('opens a login only for the transports of the provider', async () => {
      const query = new URLSearchParams({ redirectUri, codeChallenge: createVerifier().codeChallenge });

      await get(`/auth/oidc/other/login/app?${query}`).expect(404);
      await get('/auth/oidc/app-only/login').expect(404);
      await get(`/auth/oidc/unknown/login/app?${query}`).expect(404);
    });
  });
});
