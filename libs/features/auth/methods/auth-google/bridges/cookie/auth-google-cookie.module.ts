import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthGoogleModule } from '../../auth-google.module.js';

@OidcBridge({ provider: 'google', transport: 'cookie' })
@Module({
  imports: [AuthGoogleModule],
})
export class AuthGoogleCookieModule {
  static register({ module }: LoginTransportDefinition<'cookie'>): DynamicModule {
    return {
      module: AuthGoogleCookieModule,
      imports: [module],
    };
  }
}
