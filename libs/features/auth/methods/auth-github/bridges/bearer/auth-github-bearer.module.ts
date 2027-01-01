import { Module } from '@nestjs/common';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthBearerModule } from '@/features/auth/transports/auth-bearer';
import { AuthGithubModule } from '../../auth-github.module.js';

@OidcBridge({ provider: 'github', transport: 'bearer' })
@Module({
  imports: [AuthGithubModule, AuthBearerModule, AuthHandoffModule],
})
export class AuthGithubBearerModule {}
