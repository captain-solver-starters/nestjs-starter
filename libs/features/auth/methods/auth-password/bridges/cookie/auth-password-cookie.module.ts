import { type DynamicModule, Module } from '@nestjs/common';
import { type LoginTransportDefinition, COOKIE_TRANSPORT } from '@/features/auth/core/auth-core';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthPasswordModule } from '../../auth-password.module.js';
import { AuthPasswordCookieController } from './auth-password-cookie.controller.js';

@Module({
  imports: [AuthPasswordModule, ThrottlerModule],
  controllers: [AuthPasswordCookieController],
})
export class AuthPasswordCookieModule {
  static register({ module, service }: LoginTransportDefinition<'cookie'>): DynamicModule {
    return {
      module: AuthPasswordCookieModule,
      imports: [module],
      providers: [{ provide: COOKIE_TRANSPORT, useExisting: service }],
    };
  }
}
