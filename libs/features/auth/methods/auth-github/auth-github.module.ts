import { Module } from '@nestjs/common';
import { github } from '@nestjs/authentication';
import { AuthOidcModule, OidcIdentityProvider } from '@/features/auth/core/auth-oidc';
import { authGithubConfig } from './auth-github.config.js';

@OidcIdentityProvider(() => ({
  name: 'github',
  config: github(authGithubConfig()),
  toPersonName: ({ name = '' }) => {
    const [firstName, ...rest] = name.trim().split(/\s+/);
    return { firstName, lastName: rest.join(' ') };
  },
}))
@Module({
  imports: [AuthOidcModule],
})
export class AuthGithubModule {}
