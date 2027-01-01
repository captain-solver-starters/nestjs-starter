import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authHandoffEnvSchema = z.object({
  AUTH_HANDOFF_REDIRECT_URIS: z
    .string()
    .transform((uris) =>
      uris
        .split(',')
        .map((uri) => uri.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string()).min(1)),
});

export const authHandoffConfig = registerAs('authHandoff', () => {
  const env = authHandoffEnvSchema.parse(process.env);
  return { redirectUris: env.AUTH_HANDOFF_REDIRECT_URIS };
});
