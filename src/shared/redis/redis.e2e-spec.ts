import { Test, TestingModule } from '@nestjs/testing';
import type { Redis } from 'ioredis';
import { REDIS, RedisModule } from './redis.module.js';

describe('RedisModule (e2e)', () => {
  let moduleFixture: TestingModule;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [RedisModule],
    }).compile();
    await moduleFixture.init();
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('connects to redis', async () => {
    const redis = moduleFixture.get<Redis>(REDIS);

    expect(await redis.ping()).toBe('PONG');
  });
});
