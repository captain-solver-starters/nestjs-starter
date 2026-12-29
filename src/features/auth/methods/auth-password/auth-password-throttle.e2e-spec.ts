import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '@/app/app.module.js';

describe('Auth password throttling (e2e)', () => {
  let app: INestApplication<App>;

  const send = async (path: string, names: string[]) => {
    const statuses: number[] = [];
    for (const name of names) {
      const response = await request(app.getHttpServer())
        .post(path)
        .send({ email: `${name}@throttle.example.com`, password: 'x' });
      statuses.push(response.status);
    }
    return statuses;
  };

  beforeEach(async () => {
    vi.stubEnv('TRUST_PROXY', '0');
    vi.stubEnv('THROTTLER_SIGN_UP_LIMIT', '1');
    vi.stubEnv('THROTTLER_SIGN_IN_BY_IP_LIMIT', '4');
    vi.stubEnv('THROTTLER_SIGN_IN_BY_ACCOUNT_LIMIT', '2');
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  it('limits sign-ups per address', async () => {
    await expect(send('/auth/sign-up', ['a', 'b'])).resolves.toEqual([
      400, 429,
    ]);
  });

  it('limits sign-ins per address separately for every route', async () => {
    await expect(
      send('/auth/sign-in', ['a', 'b', 'c', 'd', 'e']),
    ).resolves.toEqual([401, 401, 401, 401, 429]);
    await expect(send('/auth/token', ['f'])).resolves.toEqual([401]);
  });

  it('limits sign-ins per account across routes', async () => {
    await expect(send('/auth/sign-in', ['a', 'A'])).resolves.toEqual([
      401, 401,
    ]);
    await expect(send('/auth/token', ['a', 'b'])).resolves.toEqual([429, 401]);
  });
});
