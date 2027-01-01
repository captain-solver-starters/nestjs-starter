import { Module } from '@nestjs/common';
import { bearerTransport } from '@/features/auth/transports/auth-bearer';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { AuthPasswordBearerModule, AuthPasswordCookieModule } from '@/features/auth/methods/auth-password';
import { AuthGithubBearerModule, AuthGithubCookieModule } from '@/features/auth/methods/auth-github';
import { AuthGoogleBearerModule, AuthGoogleCookieModule } from '@/features/auth/methods/auth-google';
import { AuthTelegramBearerModule, AuthTelegramCookieModule } from '@/features/auth/methods/auth-telegram';

@Module({
  imports: [
    AuthPasswordBearerModule.register(bearerTransport),
    AuthPasswordCookieModule.register(cookieTransport),
    AuthGoogleBearerModule.register(bearerTransport),
    AuthGoogleCookieModule.register(cookieTransport),
    AuthGithubBearerModule.register(bearerTransport),
    AuthGithubCookieModule.register(cookieTransport),
    AuthTelegramBearerModule.register(bearerTransport),
    AuthTelegramCookieModule.register(cookieTransport),
  ],
})
export class AuthSetupModule {}
