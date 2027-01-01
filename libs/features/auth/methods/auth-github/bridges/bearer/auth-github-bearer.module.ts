import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthGithubModule } from '../../auth-github.module.js';

@OidcBridge({ provider: 'github', transport: 'bearer' })
@Module({
  imports: [AuthGithubModule, AuthHandoffModule],
})
export class AuthGithubBearerModule {
  static register({ module }: LoginTransportDefinition<'bearer'>): DynamicModule {
    return {
      module: AuthGithubBearerModule,
      imports: [module],
    };
  }
}
