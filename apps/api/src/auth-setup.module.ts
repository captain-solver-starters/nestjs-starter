import { Module } from '@nestjs/common';
import { bearerTransport } from '@/features/auth/transports/auth-bearer';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { AuthPasswordBearerModule, AuthPasswordCookieModule } from '@/features/auth/methods/auth-password';
import { AuthGithubCookieModule } from '@/features/auth/methods/auth-github';
import { AuthGoogleCookieModule } from '@/features/auth/methods/auth-google';

@Module({
  imports: [
    AuthPasswordBearerModule.register(bearerTransport),
    AuthPasswordCookieModule.register(cookieTransport),
    AuthGoogleCookieModule.register(cookieTransport),
    AuthGithubCookieModule.register(cookieTransport),
  ],
})
export class AuthSetupModule {}
