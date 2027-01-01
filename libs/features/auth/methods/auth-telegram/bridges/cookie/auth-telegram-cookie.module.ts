import { Module } from '@nestjs/common';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthCookieModule } from '@/features/auth/transports/auth-cookie';
import { AuthTelegramModule } from '../../auth-telegram.module.js';

@OidcBridge({ provider: 'telegram', transport: 'cookie' })
@Module({
  imports: [AuthTelegramModule, AuthCookieModule],
})
export class AuthTelegramCookieModule {}
