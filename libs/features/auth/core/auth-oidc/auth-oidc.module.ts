import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { ConfigModule } from '@/shared/config';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authOidcConfig } from './auth-oidc.config.js';
import { AuthOidcController } from './auth-oidc.controller.js';
import { AuthOidcFlow } from './auth-oidc.flow.js';
import { collectIdentityProviders } from './auth-oidc.identity-providers.js';
import { authOidcRelations } from './auth-oidc.relations.js';
import { AuthOidcResolver } from './auth-oidc.resolver.js';
import { AuthOidcService } from './auth-oidc.service.js';
import { AuthOidcStateStore } from './stores/auth-oidc-state.store.js';

@AuthOptions((modules) => {
  const { callbackUrl, redirectAfterLogin } = authOidcConfig();
  return {
    oidc: {
      callbackUrl,
      redirectAfterLogin,
      providers: Object.fromEntries([...collectIdentityProviders(modules)].map(([name, { config }]) => [name, config])),
    },
  };
})
@Module({
  imports: [
    AuthCoreModule,
    ConfigModule.forFeature(authOidcConfig),
    DrizzlePostgresModule.forFeature(authOidcRelations),
    ThrottlerModule,
    UsersModule,
  ],
  controllers: [AuthOidcController],
  providers: [AuthOidcFlow, AuthOidcResolver, AuthOidcService, AuthOidcStateStore],
})
export class AuthOidcModule {}
