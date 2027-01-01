import { Module } from '@nestjs/common';
import { bearerTransport } from '@/features/auth/transports/auth-bearer';
import { cookieTransport } from '@/features/auth/transports/auth-cookie';
import { AuthPasswordBearerModule, AuthPasswordCookieModule } from '@/features/auth/methods/auth-password';

@Module({
  imports: [AuthPasswordBearerModule.register(bearerTransport), AuthPasswordCookieModule.register(cookieTransport)],
})
export class AuthSetupModule {}
