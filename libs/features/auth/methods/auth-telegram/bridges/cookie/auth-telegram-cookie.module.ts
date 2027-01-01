import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthTelegramModule } from '../../auth-telegram.module.js';

@OidcBridge({ provider: 'telegram', transport: 'cookie' })
@Module({
  imports: [AuthTelegramModule],
})
export class AuthTelegramCookieModule {
  static register({ module }: LoginTransportDefinition<'cookie'>): DynamicModule {
    return {
      module: AuthTelegramCookieModule,
      imports: [module],
    };
  }
}
