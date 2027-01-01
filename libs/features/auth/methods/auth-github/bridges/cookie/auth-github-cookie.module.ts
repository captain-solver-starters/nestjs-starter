import { type DynamicModule, Module } from '@nestjs/common';
import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthGithubModule } from '../../auth-github.module.js';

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
