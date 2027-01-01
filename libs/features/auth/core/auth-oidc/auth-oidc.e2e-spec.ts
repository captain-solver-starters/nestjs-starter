import { randomUUID } from 'node:crypto';
import { type INestApplication, Module } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { users } from '@/features/users';
import { oidcAccounts } from './entities/oidc-account.entity.js';
import { AuthOidcModule, OidcIdentityProvider } from './index.js';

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
      imports: [cookieTransport.module, TestIdentityModule, OtherIdentityModule],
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
});
