import type { RedisOptions } from 'ioredis';
import { z } from 'zod';
import { registerAs } from '@/shared/config/config.module.js';

const redisEnvSchema = z.object({
  REDIS_HOST: z.string().min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
});

export const redisConfig = registerAs('redis', () => {
  const env = redisEnvSchema.parse(process.env);
  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
  } satisfies RedisOptions;
});
