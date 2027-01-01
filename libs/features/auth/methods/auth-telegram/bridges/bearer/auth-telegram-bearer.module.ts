import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthTelegramModule } from '../../auth-telegram.module.js';

@OidcBridge({ provider: 'telegram', transport: 'bearer' })
@Module({
  imports: [AuthTelegramModule, AuthHandoffModule],
})
export class AuthTelegramBearerModule {
  static register({ module }: LoginTransportDefinition<'bearer'>): DynamicModule {
    return {
      module: AuthTelegramBearerModule,
      imports: [module],
    };
  }
}
