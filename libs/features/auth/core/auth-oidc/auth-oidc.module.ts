import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authOidcConfig } from './auth-oidc.config.js';
import { AuthOidcController } from './auth-oidc.controller.js';
import { collectIdentityProviders } from './auth-oidc.identity-providers.js';
import { authOidcRelations } from './auth-oidc.relations.js';
import { AuthOidcResolver } from './auth-oidc.resolver.js';
import { AuthOidcStateStore } from './stores/auth-oidc-state.store.js';

@AuthOptions((modules) => ({
  oidc: {
    ...authOidcConfig(),
    providers: Object.fromEntries([...collectIdentityProviders(modules)].map(([name, { config }]) => [name, config])),
  },
}))
@Module({
  imports: [AuthCoreModule, DrizzlePostgresModule.forFeature(authOidcRelations), ThrottlerModule, UsersModule],
  controllers: [AuthOidcController],
  providers: [AuthOidcResolver, AuthOidcStateStore],
})
export class AuthOidcModule {}
