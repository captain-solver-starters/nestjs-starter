import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthGithubModule } from '../../auth-github.module.js';

@OidcBridge({ provider: 'github', transport: 'cookie' })
@Module({
  imports: [AuthGithubModule],
})
export class AuthGithubCookieModule {
  static register({ module }: LoginTransportDefinition<'cookie'>): DynamicModule {
    return {
      module: AuthGithubCookieModule,
      imports: [module],
    };
  }
}
