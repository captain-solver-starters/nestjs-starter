import { Module } from '@nestjs/common';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthCookieModule } from '@/features/auth/transports/auth-cookie';
import { AuthGoogleModule } from '../../auth-google.module.js';

@OidcBridge({ provider: 'google', transport: 'cookie' })
@Module({
  imports: [AuthGoogleModule, AuthCookieModule],
})
export class AuthGoogleCookieModule {}
