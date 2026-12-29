import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authJwtConfig } from './auth-jwt.config.js';
import { AuthJwtController } from './auth-jwt.controller.js';
import { finalRelations } from './auth-jwt.relations.js';
import { AuthJwtService } from './auth-jwt.service.js';
import { JwtBearerFullProvider } from './providers/jwt-bearer-full.provider.js';
import { JwtBearerTokenProvider } from './providers/jwt-bearer-token.provider.js';
import { RefreshTokenStore } from './stores/refresh-token.store.js';

@AuthOptions(() => authJwtConfig())
@Module({
  imports: [
    AuthCoreModule,
    DrizzlePostgresModule.forFeature(finalRelations),
    ThrottlerModule,
    UsersModule,
  ],
  controllers: [AuthJwtController],
  providers: [
    AuthJwtService,
    JwtBearerFullProvider,
    JwtBearerTokenProvider,
    RefreshTokenStore,
  ],
  exports: [AuthJwtService],
})
export class AuthJwtModule {}
