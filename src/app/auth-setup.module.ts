import { Module } from '@nestjs/common';
import type { LoginTransports } from '@/features/auth/core/auth-core';
import { AuthPasswordModule } from '@/features/auth/methods/auth-password';
import { jwtTransport } from '@/features/auth/transports/auth-jwt';
import { cookieSessionTransport } from '@/features/auth/transports/auth-session';

const transports: LoginTransports = {
  session: cookieSessionTransport,
  token: jwtTransport,
};

@Module({
  imports: [AuthPasswordModule.register(transports)],
})
export class AuthSetupModule {}
