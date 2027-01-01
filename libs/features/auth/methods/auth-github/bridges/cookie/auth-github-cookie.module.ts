import { Module } from '@nestjs/common';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthCookieModule } from '@/features/auth/transports/auth-cookie';
import { AuthGithubModule } from '../../auth-github.module.js';

@OidcBridge({ provider: 'github', transport: 'cookie' })
@Module({
  imports: [AuthGithubModule, AuthCookieModule],
})
export class AuthGithubCookieModule {}
