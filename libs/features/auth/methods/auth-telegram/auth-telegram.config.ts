import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authTelegramEnvSchema = z.object({
  AUTH_TELEGRAM_CLIENT_ID: z.string().min(1),
  AUTH_TELEGRAM_CLIENT_SECRET: z.string().min(1),
});

export const authTelegramConfig = registerAs('authTelegram', () => {
  const env = authTelegramEnvSchema.parse(process.env);
  return {
    clientId: env.AUTH_TELEGRAM_CLIENT_ID,
    clientSecret: env.AUTH_TELEGRAM_CLIENT_SECRET,
  };
});
