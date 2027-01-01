import { Module } from '@nestjs/common';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthBearerModule } from '@/features/auth/transports/auth-bearer';
import { AuthTelegramModule } from '../../auth-telegram.module.js';

@OidcBridge({ provider: 'telegram', transport: 'bearer' })
@Module({
  imports: [AuthTelegramModule, AuthBearerModule, AuthHandoffModule],
})
export class AuthTelegramBearerModule {}
