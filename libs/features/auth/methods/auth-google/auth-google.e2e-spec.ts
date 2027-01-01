import { generateKeyPairSync, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { JwtSigner } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ApiModule } from '@/api/api.module.js';
import { users } from '@/features/users';

describe('Auth Google (e2e)', () => {
  const issuer = 'https://accounts.google.com';
  const lastName = `${randomUUID()}.auth-google.test`;
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const signer = new JwtSigner({ key: privateKey });
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let idTokenClaims: Record<string, unknown>;

  const answerAsGoogle = async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : input.toString();
    switch (url) {
      case `${issuer}/.well-known/openid-configuration`:
        return Response.json({
          issuer,
          authorization_endpoint: `${issuer}/o/oauth2/v2/auth`,
          token_endpoint: 'https://oauth2.googleapis.com/token',
          jwks_uri: 'https://www.googleapis.com/oauth2/v3/certs',
        });
      case 'https://www.googleapis.com/oauth2/v3/certs':
        return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', use: 'sig' }] });
      case 'https://oauth2.googleapis.com/token':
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
    const login = await request(app.getHttpServer()).get('/auth/oidc/google/login').expect(302);
    const location = new URL(login.get('Location')!);
    idTokenClaims = {
      iss: issuer,
      aud: 'google-client-id',
      sub: randomUUID(),
      nonce: location.searchParams.get('nonce'),
      given_name: 'Taras',
      family_name: lastName,
      ...claims,
    };
    const callback = await request(app.getHttpServer())
      .get('/auth/oidc/google/callback')
      .query({ code: 'code', state: location.searchParams.get('state') })
      .set('Cookie', login.get('Set-Cookie')![0].split(';')[0]);
    return { location, callback };
  };

  beforeAll(async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(answerAsGoogle);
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

  it('signs a browser in with Google', async () => {
    const { location, callback } = await signIn();

    expect(location.origin).toBe(issuer);
    expect(location.searchParams.get('client_id')).toBe('google-client-id');
    expect(callback.status).toBe(302);
    const session = callback.get('Set-Cookie')!.find((cookie) => cookie.startsWith('__Host-sid='))!;
    const { body } = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', session.split(';')[0])
      .expect(200);
    expect(body).toMatchObject({ firstName: 'Taras', lastName });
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
      .get('/auth/oidc/google/login/app')
      .query({ redirectUri: 'com.example.app:/callback', codeChallenge: 'a'.repeat(43) })
      .expect(302);

    expect(new URL(response.get('Location')!).searchParams.get('client_id')).toBe('google-client-id');
  });
});
