import { Module } from '@nestjs/common';
import { AuthHandoffModule } from '@/features/auth/core/auth-handoff';
import { OidcBridge } from '@/features/auth/core/auth-oidc';
import { AuthBearerModule } from '@/features/auth/transports/auth-bearer';
import { AuthGoogleModule } from '../../auth-google.module.js';

@OidcBridge({ provider: 'google', transport: 'bearer' })
@Module({
  imports: [AuthGoogleModule, AuthBearerModule, AuthHandoffModule],
})
export class AuthGoogleBearerModule {}
