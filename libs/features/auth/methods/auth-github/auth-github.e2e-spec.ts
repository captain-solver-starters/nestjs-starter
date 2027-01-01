import { randomInt, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ApiModule } from '@/api/api.module.js';
import { users } from '@/features/users';

describe('Auth GitHub (e2e)', () => {
  const lastName = `${randomUUID()}.auth-github.test`;
  const createdUserIds: string[] = [];
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let profile: { id: number; login: string; name: string | null };

  const answerAsGithub = async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : input.toString();
    switch (url) {
      case 'https://github.com/login/oauth/access_token':
        return Response.json({ access_token: 'access-token', token_type: 'bearer', scope: 'read:user,user:email' });
      case 'https://api.github.com/user':
        return Response.json(profile);
      case 'https://api.github.com/user/emails':
        return Response.json([{ email: 'taras@example.com', primary: true, verified: true }]);
      default:
        throw new Error(`Unexpected request to ${url}`);
    }
  };

  const signIn = async (name: string | null) => {
    profile = { id: randomInt(2 ** 40), login: 'taras', name };
    const login = await request(app.getHttpServer()).get('/auth/oidc/github/login').expect(302);
    const location = new URL(login.get('Location')!);
    const callback = await request(app.getHttpServer())
      .get('/auth/oidc/github/callback')
      .query({ code: 'code', state: location.searchParams.get('state') })
      .set('Cookie', login.get('Set-Cookie')![0].split(';')[0])
      .expect(302);
    const session = callback.get('Set-Cookie')!.find((cookie) => cookie.startsWith('__Host-sid='))!;
    const { body: user } = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', session.split(';')[0])
      .expect(200);
    createdUserIds.push(user.id);
    return { location, user };
  };

  beforeAll(async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(answerAsGithub);
    const moduleFixture = await Test.createTestingModule({ imports: [ApiModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    db = app.get<NodePgDatabase>(getDrizzleToken('postgres'), { strict: false });
  });

  afterAll(async () => {
    await db?.delete(users).where(inArray(users.id, createdUserIds));
    await app?.close();
    vi.restoreAllMocks();
  });

  it('signs a browser in with GitHub', async () => {
    const { location, user } = await signIn(`Taras ${lastName}`);

    expect(location.origin + location.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(location.searchParams.get('client_id')).toBe('github-client-id');
    expect(location.searchParams.get('redirect_uri')).toBe('http://localhost:3000/auth/oidc/github/callback');
    expect(user).toMatchObject({ firstName: 'Taras', lastName });
  });

  it.each([
    ['Taras', 'Taras', null],
    ['  Taras   Hryhorovych  Shevchenko ', 'Taras', 'Hryhorovych Shevchenko'],
    [null, 'taras', null],
  ])('splits the name %o', async (name, firstName, expectedLastName) => {
    const { user } = await signIn(name);

    expect(user).toMatchObject({ firstName, lastName: expectedLastName });
  });

  it('starts a login from an application', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/oidc/github/login/app')
      .query({ redirectUri: 'com.example.app:/callback', codeChallenge: 'a'.repeat(43) })
      .expect(302);

    expect(new URL(response.get('Location')!).searchParams.get('client_id')).toBe('github-client-id');
  });
});
