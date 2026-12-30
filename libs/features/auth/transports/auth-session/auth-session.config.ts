import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authSessionEnvSchema = z.object({
  JWT_SECRET: z.string().min(32),
});

export const authSessionConfig = registerAs('authSession', () => {
  const env = authSessionEnvSchema.parse(process.env);
  return {
    session: {
      cookieName: '__Host-sid',
      absoluteTtl: '14d',
      idleTtl: '3d',
    },
    token: {
      cookieName: '__Host-session-token',
      key: env.JWT_SECRET,
      type: 'session+jwt',
      ttlSeconds: 15 * 60,
    },
  } as const;
});
