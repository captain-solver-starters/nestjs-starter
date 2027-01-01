import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authCookieEnvSchema = z.object({
  AUTH_JWT_SECRET: z.string().min(32),
});

export const authCookieConfig = registerAs('authCookie', () => {
  const env = authCookieEnvSchema.parse(process.env);
  return {
    session: {
      cookieName: '__Host-sid',
      absoluteTtl: '14d',
      idleTtl: '3d',
    },
    token: {
      cookieName: '__Host-session-token',
      key: env.AUTH_JWT_SECRET,
      type: 'session+jwt',
      ttlSeconds: 15 * 60,
    },
  } as const;
});
