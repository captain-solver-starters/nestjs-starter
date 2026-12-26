import { redisConfig } from './redis.config.js';

describe('redisConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('REDIS_HOST', 'redis-host');
    vi.stubEnv('REDIS_PORT', '6380');

    expect(redisConfig()).toEqual({ host: 'redis-host', port: 6380 });
  });

  it('rejects invalid environment variables', () => {
    vi.stubEnv('REDIS_PORT', 'invalid');

    expect(() => redisConfig()).toThrow('REDIS_PORT');
  });
});
