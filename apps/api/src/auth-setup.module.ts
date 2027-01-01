import { Module } from '@nestjs/common';
import { AuthPasswordBearerModule, AuthPasswordCookieModule } from '@/features/auth/methods/auth-password';
import { AuthGithubBearerModule, AuthGithubCookieModule } from '@/features/auth/methods/auth-github';
import { AuthGoogleBearerModule, AuthGoogleCookieModule } from '@/features/auth/methods/auth-google';
import { AuthTelegramBearerModule, AuthTelegramCookieModule } from '@/features/auth/methods/auth-telegram';

@Module({
  imports: [
    AuthPasswordBearerModule,
    AuthPasswordCookieModule,
    AuthGoogleBearerModule,
    AuthGoogleCookieModule,
    AuthGithubBearerModule,
    AuthGithubCookieModule,
    AuthTelegramBearerModule,
    AuthTelegramCookieModule,
  ],
})
export class AuthSetupModule {}
