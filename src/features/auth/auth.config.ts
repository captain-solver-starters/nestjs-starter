import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authEnvSchema = z.object({
  JWT_SECRET: z.string().min(32),
});

export const authConfig = registerAs('auth', () => {
  const env = authEnvSchema.parse(process.env);
  return {
    session: { absoluteTtl: '14d', idleTtl: '3d' },
    accessToken: { key: env.JWT_SECRET, ttl: '15m' },
    refreshToken: { ttl: '30d', absoluteTtl: '90d' },
  } as const;
});
