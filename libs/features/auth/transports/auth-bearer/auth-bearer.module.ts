import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authBearerConfig } from './auth-bearer.config.js';
import { AuthBearerController } from './auth-bearer.controller.js';
import { finalRelations } from './auth-bearer.relations.js';
import { AuthBearerService } from './auth-bearer.service.js';
import { BearerUserProvider } from './providers/bearer-user.provider.js';
import { BearerUserClaimsProvider } from './providers/bearer-user-claims.provider.js';
import { BearerRefreshTokenStore } from './stores/bearer-refresh-token.store.js';

@AuthOptions(() => authBearerConfig())
@Module({
  imports: [AuthCoreModule, DrizzlePostgresModule.forFeature(finalRelations), ThrottlerModule, UsersModule],
  controllers: [AuthBearerController],
  providers: [AuthBearerService, BearerUserProvider, BearerUserClaimsProvider, BearerRefreshTokenStore],
  exports: [AuthBearerService],
})
export class AuthBearerModule {}
