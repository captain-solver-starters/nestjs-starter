import { Module } from '@nestjs/common';
import { bearerTransport } from '@/features/auth/transports/auth-bearer';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { AuthPasswordBearerModule, AuthPasswordCookieModule } from '@/features/auth/methods/auth-password';
import { AuthGoogleCookieModule } from '@/features/auth/methods/auth-google';

@Module({
  imports: [
    AuthPasswordBearerModule.register(bearerTransport),
    AuthPasswordCookieModule.register(cookieTransport),
    AuthGoogleCookieModule.register(cookieTransport),
  ],
})
export class AuthSetupModule {}
