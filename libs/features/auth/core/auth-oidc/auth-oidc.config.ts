import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authOidcEnvSchema = z.object({
  AUTH_OIDC_CALLBACK_ORIGIN: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
  AUTH_OIDC_REDIRECT_AFTER_LOGIN: z.string().min(1).default('/'),
  AUTH_OIDC_REDIRECT_AFTER_ERROR: z.string().min(1).default('/'),
});

export const authOidcConfig = registerAs('authOidc', () => {
  const env = authOidcEnvSchema.parse(process.env);
  return {
    callbackUrl: `${env.AUTH_OIDC_CALLBACK_ORIGIN}/auth/oidc/:provider/callback`,
    redirectAfterLogin: env.AUTH_OIDC_REDIRECT_AFTER_LOGIN,
    redirectAfterError: env.AUTH_OIDC_REDIRECT_AFTER_ERROR,
  };
});
