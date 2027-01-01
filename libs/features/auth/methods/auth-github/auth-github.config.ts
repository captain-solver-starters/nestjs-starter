import { z } from 'zod';
import { registerAs } from '@/shared/config';

const authGithubEnvSchema = z.object({
  AUTH_GITHUB_CLIENT_ID: z.string().min(1),
  AUTH_GITHUB_CLIENT_SECRET: z.string().min(1),
});

export const authGithubConfig = registerAs('authGithub', () => {
  const env = authGithubEnvSchema.parse(process.env);
  return {
    clientId: env.AUTH_GITHUB_CLIENT_ID,
    clientSecret: env.AUTH_GITHUB_CLIENT_SECRET,
  };
});
