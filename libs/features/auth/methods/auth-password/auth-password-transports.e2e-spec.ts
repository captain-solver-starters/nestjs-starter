import { randomUUID } from 'node:crypto';
import type { INestApplication, ModuleMetadata } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { bearerTransport } from '@/features/auth/transports/auth-bearer';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { users } from '@/features/users';
import { AuthPasswordCookieModule, AuthPasswordBearerModule } from './index.js';

describe('Auth password transports (e2e)', () => {
  const lastName = `${randomUUID()}.login-types.test`;
  const password = 'correct horse battery staple';
  let app: INestApplication<App> | undefined;

  const start = async (...imports: NonNullable<ModuleMetadata['imports']>) => {
    const moduleFixture = await Test.createTestingModule({ imports }).compile();
    app = moduleFixture.createNestApplication<INestApplication<App>>();
    await app.init();
    return app.getHttpServer();
  };

  const signUp = async (server: App) => {
    const email = `${randomUUID()}@login-types.example.com`;
    await request(server).post('/auth/sign-up').send({ email, password, firstName: 'Test', lastName }).expect(201);
    return email;
  };

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app
      ?.get<NodePgDatabase>(getDrizzleToken('postgres'), { strict: false })
      .delete(users)
      .where(eq(users.lastName, lastName));
    await app?.close();
    app = undefined;
  });

  it('works with cookies only in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const server = await start(AuthPasswordCookieModule.register(cookieTransport));
    const email = await signUp(server);

    await request(server).post('/auth/token').send({ email, password: 'wrong' }).expect(404);
    const response = await request(server).post('/auth/sign-in').send({ email, password }).expect(200);
    const cookie = response.get('Set-Cookie')![0].split(';')[0];
    await request(server).get('/auth/me').set('Cookie', cookie).expect(200);
    await request(server).post('/auth/sign-out-everywhere').set('Cookie', cookie).expect(204);
    await request(server).get('/auth/me').set('Cookie', cookie).expect(401);
    await request(server).post('/auth/token/refresh').expect(404);
  });

  it('works with bearer tokens only in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AUTH_HANDOFF_REDIRECT_URIS', undefined);
    const server = await start(AuthPasswordBearerModule.register(bearerTransport));
    const email = await signUp(server);

    await request(server).post('/auth/sign-in').send({ email, password: 'wrong' }).expect(404);
    const { body } = await request(server).post('/auth/token').send({ email, password }).expect(200);
    const { accessToken, refreshToken } = body as {
      accessToken: string;
      refreshToken: string;
    };
    await request(server).post('/auth/sign-out-everywhere').auth(accessToken, { type: 'bearer' }).expect(204);
    await request(server).post('/auth/token/refresh').send({ refreshToken }).expect(401);
    await request(server).post('/auth/sign-out').expect(404);
    await request(server).post('/auth/token/exchange').expect(404);
  });
});
