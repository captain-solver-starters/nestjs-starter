import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { ConfigModule } from '@/shared/config';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authSessionConfig } from './auth-session.config.js';
import { AuthSessionController } from './auth-session.controller.js';
import { finalRelations } from './auth-session.relations.js';
import { AuthSessionService } from './auth-session.service.js';
import { SessionCookieFullProvider } from './providers/session-cookie-full.provider.js';
import { SessionCookieTokenProvider } from './providers/session-cookie-token.provider.js';
import { SessionStore } from './stores/session.store.js';

@AuthOptions(() => ({ session: authSessionConfig().session }))
@Module({
  imports: [
    AuthCoreModule,
    ConfigModule.forFeature(authSessionConfig),
    DrizzlePostgresModule.forFeature(finalRelations),
    ThrottlerModule,
    UsersModule,
  ],
  controllers: [AuthSessionController],
  providers: [
    AuthSessionService,
    SessionCookieFullProvider,
    SessionCookieTokenProvider,
    SessionStore,
  ],
  exports: [AuthSessionService],
})
export class AuthSessionModule {}
