import type { PoolConfig } from 'pg';
import { z } from 'zod';
import { registerAs } from '@/shared/config/config.module.js';

export const drizzlePostgresEnvSchema = z.object({
  POSTGRES_HOST: z.string().min(1).default('localhost'),
  POSTGRES_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  POSTGRES_USER: z.string().min(1),
  POSTGRES_PASSWORD: z.string().min(1),
  POSTGRES_DB: z.string().min(1),
});

export const drizzlePostgresConfig = registerAs('postgres', () => {
  const env = drizzlePostgresEnvSchema.parse(process.env);
  return {
    host: env.POSTGRES_HOST,
    port: env.POSTGRES_PORT,
    user: env.POSTGRES_USER,
    password: env.POSTGRES_PASSWORD,
    database: env.POSTGRES_DB,
  } satisfies PoolConfig;
});
