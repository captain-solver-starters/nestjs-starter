import { Module } from '@nestjs/common';
import { AuthPasswordModule } from '@/features/auth/methods/auth-password';
import { jwtTransport } from '@/features/auth/transports/auth-jwt';
import { cookieSessionTransport } from '@/features/auth/transports/auth-session';

@Module({
  imports: [
    AuthPasswordModule.register({
      session: cookieSessionTransport,
      token: jwtTransport,
    }),
  ],
})
export class AuthSetupModule {}
