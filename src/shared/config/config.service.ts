import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { RedisOptions } from 'ioredis';
import type { Env } from './env.schema.js';

@Injectable()
export class ConfigService {
  constructor(private readonly config: NestConfigService<Env, true>) {}

  getPort() {
    return this.config.get('PORT', { infer: true });
  }

  getPostgresConfig() {
    return {
      type: 'postgres',
      host: this.config.get('POSTGRES_HOST', { infer: true }),
      port: this.config.get('POSTGRES_PORT', { infer: true }),
      username: this.config.get('POSTGRES_USER', { infer: true }),
      password: this.config.get('POSTGRES_PASSWORD', { infer: true }),
      database: this.config.get('POSTGRES_DB', { infer: true }),
      synchronize: false,
      autoLoadEntities: true,
    } satisfies TypeOrmModuleOptions;
  }

  getRedisConfig() {
    return {
      host: this.config.get('REDIS_HOST', { infer: true }),
      port: this.config.get('REDIS_PORT', { infer: true }),
    } satisfies RedisOptions;
  }
}
