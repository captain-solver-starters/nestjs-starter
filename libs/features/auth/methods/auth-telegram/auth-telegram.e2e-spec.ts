import { generateKeyPairSync, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { JwtSigner } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ApiModule } from '@/api/api.module.js';
import { users } from '@/features/users';

describe('Auth Telegram (e2e)', () => {
  const issuer = 'https://oauth.telegram.org';
  const lastName = `${randomUUID()}.auth-telegram.test`;
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const signer = new JwtSigner({ key: privateKey });
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let idTokenClaims: Record<string, unknown>;

  const answerAsTelegram = async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : input.toString();
    switch (url) {
      case `${issuer}/.well-known/openid-configuration`:
        return Response.json({
          issuer,
          authorization_endpoint: `${issuer}/auth`,
          token_endpoint: `${issuer}/token`,
          jwks_uri: `${issuer}/.well-known/jwks.json`,
        });
      case `${issuer}/.well-known/jwks.json`:
        return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', use: 'sig' }] });
      case `${issuer}/token`:
        return Response.json({
          access_token: 'access-token',
          token_type: 'Bearer',
          id_token: signer.sign(idTokenClaims, { ttl: 60_000 }),
        });
      default:
        throw new Error(`Unexpected request to ${url}`);
    }
  };

  const signIn = async (claims: Record<string, unknown> = {}) => {
    const login = await request(app.getHttpServer()).get('/auth/oidc/telegram/login').expect(302);
    const location = new URL(login.get('Location')!);
    idTokenClaims = {
      iss: issuer,
      aud: 'telegram-client-id',
      sub: randomUUID(),
      id: 987654321,
      nonce: location.searchParams.get('nonce'),
      given_name: 'Taras',
      family_name: lastName,
      ...claims,
    };
    const callback = await request(app.getHttpServer())
      .get('/auth/oidc/telegram/callback')
      .query({ code: 'code', state: location.searchParams.get('state') })
      .set('Cookie', login.get('Set-Cookie')![0].split(';')[0]);
    return { location, callback };
  };

  beforeAll(async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(answerAsTelegram);
    const moduleFixture = await Test.createTestingModule({ imports: [ApiModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    db = app.get<NodePgDatabase>(getDrizzleToken('postgres'), { strict: false });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await app?.close();
    vi.restoreAllMocks();
  });

  it('signs a browser in with Telegram', async () => {
    const { location, callback } = await signIn();

    expect(location.origin + location.pathname).toBe(`${issuer}/auth`);
    expect(location.searchParams.get('scope')).toBe('openid profile');
    expect(location.searchParams.get('client_id')).toBe('telegram-client-id');
    expect(callback.status).toBe(302);
    const session = callback.get('Set-Cookie')!.find((cookie) => cookie.startsWith('__Host-sid='))!;
    const { body } = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', session.split(';')[0])
      .expect(200);
    expect(body).toMatchObject({ firstName: 'Taras', lastName });
    const accounts = await db
      .select({ providerUserId: sql`provider_user_id` })
      .from(sql`oidc_accounts`)
      .where(sql`user_id = ${body.id}`);
    expect(accounts).toEqual([{ providerUserId: '987654321' }]);
  });

  it.each([{ aud: 'another-client' }, { nonce: 'another-login' }, { iss: 'https://attacker.example' }])(
    'refuses an ID token with %o',
    async (claims) => {
      const { callback } = await signIn(claims);

      expect(callback.get('Location')).toBe('/?error=login_failed');
      expect(callback.get('Set-Cookie')).toBeUndefined();
    },
  );

  it('starts a login from an application', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/oidc/telegram/login/app')
      .query({ redirectUri: 'com.example.app:/callback', codeChallenge: 'a'.repeat(43) })
      .expect(302);

    expect(new URL(response.get('Location')!).searchParams.get('client_id')).toBe('telegram-client-id');
  });
});
