import { z } from 'zod';
import { registerAs } from '@/shared/config/config.module.js';

const appEnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
});

export const appConfig = registerAs('app', () => {
  const env = appEnvSchema.parse(process.env);
  return { nodeEnv: env.NODE_ENV, port: env.PORT };
});
