import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthGoogleModule } from '../../auth-google.module.js';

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
