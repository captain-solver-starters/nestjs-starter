import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { ConfigModule } from '@/shared/config';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authCookieConfig } from './auth-cookie.config.js';
import { AuthCookieController } from './auth-cookie.controller.js';
import { finalRelations } from './auth-cookie.relations.js';
import { AuthCookieService } from './auth-cookie.service.js';
import { CookieUserProvider } from './providers/cookie-user.provider.js';
import { CookieUserClaimsProvider } from './providers/cookie-user-claims.provider.js';
import { CookieSessionStore } from './stores/cookie-session.store.js';

@AuthOptions(() => ({ session: authCookieConfig().session }))
@Module({
  imports: [
    AuthCoreModule,
    ConfigModule.forFeature(authCookieConfig),
    DrizzlePostgresModule.forFeature(finalRelations),
    ThrottlerModule,
    UsersModule,
  ],
  controllers: [AuthCookieController],
  providers: [AuthCookieService, CookieUserProvider, CookieUserClaimsProvider, CookieSessionStore],
  exports: [AuthCookieService],
})
export class AuthCookieModule {}
