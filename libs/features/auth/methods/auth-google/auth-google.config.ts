import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authGoogleEnvSchema = z.object({
  AUTH_GOOGLE_CLIENT_ID: z.string().min(1),
  AUTH_GOOGLE_CLIENT_SECRET: z.string().min(1),
});

export const authGoogleConfig = registerAs('authGoogle', () => {
  const env = authGoogleEnvSchema.parse(process.env);
  return {
    clientId: env.AUTH_GOOGLE_CLIENT_ID,
    clientSecret: env.AUTH_GOOGLE_CLIENT_SECRET,
  };
});
