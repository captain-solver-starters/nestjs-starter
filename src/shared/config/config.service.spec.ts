import type { ConfigService as NestConfigService } from '@nestjs/config';
import { ConfigService } from './config.service.js';
import type { Env } from './env.schema.js';

const env: Env = {
  NODE_ENV: 'test',
  PORT: 3001,
  POSTGRES_HOST: 'postgres-host',
  POSTGRES_PORT: 5433,
  POSTGRES_USER: 'user',
  POSTGRES_PASSWORD: 'secret',
  POSTGRES_DB: 'db',
  REDIS_HOST: 'redis-host',
  REDIS_PORT: 6380,
};

describe('ConfigService', () => {
  const config = new ConfigService({
    get: (key: keyof Env) => env[key],
  } as unknown as NestConfigService<Env, true>);

  it('returns port', () => {
    expect(config.getPort()).toBe(3001);
  });

  it('returns postgres config with schema synchronization turned off', () => {
    expect(config.getPostgresConfig()).toEqual({
      type: 'postgres',
      host: 'postgres-host',
      port: 5433,
      username: 'user',
      password: 'secret',
      database: 'db',
      synchronize: false,
      autoLoadEntities: true,
    });
  });

  it('returns redis config', () => {
    expect(config.getRedisConfig()).toEqual({
      host: 'redis-host',
      port: 6380,
    });
  });
});
