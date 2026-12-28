import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ConfigModule, type ConfigType } from '@/shared/config';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { UsersModule } from '@/features/users';
import { authConfig } from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { JwtAuthProvider } from './providers/jwt-auth.provider.js';
import { SessionAuthProvider } from './providers/session-auth.provider.js';
import { finalRelations } from './auth.relations.js';
import { DrizzleRefreshTokenStore } from './stores/refresh-token.store.js';
import { DrizzleSessionStore } from './stores/session.store.js';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      globalGuard: false,
      isGlobal: false,
      imports: [ConfigModule.forFeature(authConfig)],
      inject: [authConfig.KEY],
      useFactory: (config: ConfigType<typeof authConfig>) => config,
    }),
    DrizzlePostgresModule.forFeature(finalRelations),
    ThrottlerModule,
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    SessionAuthProvider,
    JwtAuthProvider,
    DrizzleSessionStore,
    DrizzleRefreshTokenStore,
  ],
  exports: [AuthenticationModule],
})
export class AuthModule {}
