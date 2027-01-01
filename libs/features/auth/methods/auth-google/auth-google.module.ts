import { Module } from '@nestjs/common';
import { google } from '@nestjs/authentication';
import { AuthOidcModule, OidcIdentityProvider } from '@/features/auth/core/auth-oidc';
import { authGoogleConfig } from './auth-google.config.js';

@OidcIdentityProvider(() => ({
  name: 'google',
  config: google(authGoogleConfig()),
  toPersonName: ({ claims }) => ({ firstName: claims.given_name, lastName: claims.family_name }),
}))
@Module({
  imports: [AuthOidcModule],
})
export class AuthGoogleModule {}
