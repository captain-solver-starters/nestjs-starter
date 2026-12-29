import { type DynamicModule, Module } from '@nestjs/common';
import {
  AuthCoreModule,
  type LoginTransports,
  SESSION_TRANSPORT,
  TOKEN_TRANSPORT,
} from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthPasswordSessionController } from './auth-password-session.controller.js';
import { AuthPasswordTokenController } from './auth-password-token.controller.js';
import { AuthPasswordController } from './auth-password.controller.js';
import { AuthPasswordService } from './auth-password.service.js';
import { authPasswordRelations } from './auth-password.relations.js';

@Module({
  imports: [
    AuthCoreModule,
    UsersModule,
    DrizzlePostgresModule.forFeature(authPasswordRelations),
    ThrottlerModule,
  ],
  controllers: [AuthPasswordController],
  providers: [AuthPasswordService],
})
export class AuthPasswordModule {
  static register({ session, token }: LoginTransports): DynamicModule {
    return {
      module: AuthPasswordModule,
      imports: [
        ...(session ? [session.module] : []),
        ...(token ? [token.module] : []),
      ],
      controllers: [
        ...(session ? [AuthPasswordSessionController] : []),
        ...(token ? [AuthPasswordTokenController] : []),
      ],
      providers: [
        ...(session
          ? [{ provide: SESSION_TRANSPORT, useExisting: session.service }]
          : []),
        ...(token
          ? [{ provide: TOKEN_TRANSPORT, useExisting: token.service }]
          : []),
      ],
    };
  }
}
