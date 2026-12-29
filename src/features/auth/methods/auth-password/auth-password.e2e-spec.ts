import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq, inArray, like } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '@/app/app.module.js';
import { emailPasswordCredentials } from './entities/email-password-credential.entity.js';
import { users } from '@/features/users';

describe('Auth password (e2e)', () => {
  const emailDomain = `${randomUUID()}.example.com`;
  const password = 'correct horse battery staple';
  const fullName = { firstName: 'Taras', lastName: 'Shevchenko' };
  let app: INestApplication<App>;
  let db: NodePgDatabase;

  const post = (path: string) => request(app.getHttpServer()).post(path);
  const me = () => request(app.getHttpServer()).get('/auth/me');

  const signUp = async (name: string) => {
    const email = `${name}@${emailDomain}`;
    await post('/auth/sign-up')
      .send({ email, password, ...fullName })
      .expect(201);
    return email;
  };

  const signIn = async (email: string) => {
    const response = await post('/auth/sign-in')
      .send({ email, password })
      .expect(200);
    expect(response.body).toMatchObject(fullName);
    return response.get('Set-Cookie')![0].split(';')[0];
  };

  const issueTokens = async (email: string) => {
    const response = await post('/auth/token')
      .send({ email, password })
      .expect(200);
    expect(response.get('Set-Cookie')).toBeUndefined();
    return response.body as { accessToken: string; refreshToken: string };
  };

  const userIdsByEmail = (pattern: string) =>
    db
      .select({ userId: emailPasswordCredentials.userId })
      .from(emailPasswordCredentials)
      .where(like(emailPasswordCredentials.email, pattern));

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    app.enableCsrfProtection();
    await app.init();
    db = app.get<NodePgDatabase>(getDrizzleToken('postgres'), {
      strict: false,
    });
  });

  afterAll(async () => {
    await db
      ?.delete(users)
      .where(inArray(users.id, userIdsByEmail(`%@${emailDomain}`)));
    await app?.close();
  });

  it('creates an account without exposing credentials', async () => {
    const response = await post('/auth/sign-up')
      .send({
        email: ` New@${emailDomain.toUpperCase()} `,
        password,
        firstName: ' Taras ',
        lastName: 'Shevchenko',
      })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/),
      firstName: 'Taras',
      lastName: 'Shevchenko',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('creates one account when sign-ups race', async () => {
    const email = `race@${emailDomain}`;
    const raceName = { firstName: 'Race', lastName: emailDomain };
    const responses = await Promise.all(
      [1, 2].map(() =>
        post('/auth/sign-up').send({ email, password, ...raceName }),
      ),
    );

    expect(
      responses.map(({ status }) => status).toSorted((a, b) => a - b),
    ).toEqual([201, 409]);
    await expect(
      db.select().from(users).where(eq(users.lastName, emailDomain)),
    ).resolves.toHaveLength(1);
  });

  it('rejects invalid input', async () => {
    await post('/auth/sign-up')
      .send({ email: 'invalid', password: '1234' })
      .expect(400);
  });

  it('signs a browser in and out with a cookie', async () => {
    const cookie = await signIn(await signUp('web'));

    await me().set('Cookie', cookie).expect(200);
    await post('/auth/sign-out').set('Cookie', cookie).expect(204);
    await me().set('Cookie', cookie).expect(401);
  });

  it('refuses a cross-site sign-in', async () => {
    const email = await signUp('csrf');

    await post('/auth/sign-in')
      .set('Origin', 'https://attacker.example')
      .set('Sec-Fetch-Site', 'cross-site')
      .send({ email, password })
      .expect(403);
  });

  it('signs a mobile client in and rotates its tokens', async () => {
    const first = await issueTokens(await signUp('mobile'));
    await me().auth(first.accessToken, { type: 'bearer' }).expect(200);

    const { body: second } = await post('/auth/token/refresh')
      .send({ refreshToken: first.refreshToken })
      .expect(200);
    await me().auth(second.accessToken, { type: 'bearer' }).expect(200);

    await post('/auth/token/refresh')
      .send({ refreshToken: first.refreshToken })
      .expect(401);
    await post('/auth/token/refresh')
      .send({ refreshToken: second.refreshToken })
      .expect(401);
  });

  it('revokes a refresh token', async () => {
    const { refreshToken } = await issueTokens(await signUp('revoke'));

    await post('/auth/token/revoke').send({ refreshToken }).expect(204);
    await post('/auth/token/refresh').send({ refreshToken }).expect(401);
  });

  it('signs out of every client', async () => {
    const email = await signUp('everywhere');
    const cookie = await signIn(email);
    const { refreshToken } = await issueTokens(email);

    await post('/auth/sign-out-everywhere').set('Cookie', cookie).expect(204);

    await me().set('Cookie', cookie).expect(401);
    await post('/auth/token/refresh').send({ refreshToken }).expect(401);
  });

  it('rejects the access of a deleted user', async () => {
    const email = await signUp('deleted');
    const { accessToken } = await issueTokens(email);
    await db.delete(users).where(inArray(users.id, userIdsByEmail(email)));

    await me().auth(accessToken, { type: 'bearer' }).expect(401);
  });

  it('requires authentication', async () => {
    await me().expect(401);
    await post('/auth/sign-out-everywhere').expect(401);
  });

  it('limits password attempts across web and mobile sign-in', async () => {
    const attempt = { email: `unknown@${emailDomain}`, password: 'wrong' };
    const statuses: number[] = [];
    for (const path of [
      '/auth/sign-in',
      '/auth/token',
      '/auth/sign-in',
      '/auth/token',
      '/auth/sign-in',
      '/auth/token',
    ]) {
      statuses.push((await post(path).send(attempt)).status);
    }

    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });
});
