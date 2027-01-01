import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authBearerEnvSchema = z.object({
  AUTH_JWT_SECRET: z.string().min(32),
});

export const authBearerConfig = registerAs('authBearer', () => {
  const env = authBearerEnvSchema.parse(process.env);
  return {
    accessToken: { key: env.AUTH_JWT_SECRET, type: 'at+jwt', ttl: '15m' },
    refreshToken: { ttl: '30d', absoluteTtl: '90d' },
  } as const;
});
