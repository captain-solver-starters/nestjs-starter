import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthGoogleModule } from '../../auth-google.module.js';

@OidcBridge({ provider: 'google', transport: 'bearer' })
@Module({
  imports: [AuthGoogleModule, AuthHandoffModule],
})
export class AuthGoogleBearerModule {
  static register({ module }: LoginTransportDefinition<'bearer'>): DynamicModule {
    return {
      module: AuthGoogleBearerModule,
      imports: [module],
    };
  }
}
