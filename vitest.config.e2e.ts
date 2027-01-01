import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: {
      AUTH_OIDC_CALLBACK_ORIGIN: 'http://localhost:3000',
      AUTH_HANDOFF_REDIRECT_URIS: 'com.example.app:/callback, https://app.example.com/callback',
      AUTH_GOOGLE_CLIENT_ID: 'google-client-id',
      AUTH_GOOGLE_CLIENT_SECRET: 'google-client-secret',
      AUTH_GITHUB_CLIENT_ID: 'github-client-id',
      AUTH_GITHUB_CLIENT_SECRET: 'github-client-secret',
      AUTH_TELEGRAM_CLIENT_ID: 'telegram-client-id',
      AUTH_TELEGRAM_CLIENT_SECRET: 'telegram-client-secret',
    },
  },
});
