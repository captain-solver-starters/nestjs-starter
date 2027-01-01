import { Module } from '@nestjs/common';
import { AuthOidcModule, OidcIdentityProvider } from '@/features/auth/core/auth-oidc';
import { authTelegramConfig } from './auth-telegram.config.js';

@OidcIdentityProvider(() => ({
  name: 'telegram',
  config: { issuer: 'https://oauth.telegram.org', scopes: ['openid', 'profile'], ...authTelegramConfig() },
  toPersonName: ({ claims }) => ({ firstName: claims.given_name, lastName: claims.family_name }),
  toProviderUserId: ({ claims }) => claims.id,
}))
@Module({
  imports: [AuthOidcModule],
})
export class AuthTelegramModule {}
