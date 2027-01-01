import { type DynamicModule, Module } from '@nestjs/common';
import { type LoginTransportDefinition, BEARER_TRANSPORT } from '@/features/auth/core/auth-core';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthPasswordModule } from '../../auth-password.module.js';
import { AuthPasswordBearerController } from './auth-password-bearer.controller.js';

@Module({
  imports: [AuthPasswordModule, ThrottlerModule],
  controllers: [AuthPasswordBearerController],
})
export class AuthPasswordBearerModule {
  static register({ module, service }: LoginTransportDefinition<'bearer'>): DynamicModule {
    return {
      module: AuthPasswordBearerModule,
      imports: [module],
      providers: [{ provide: BEARER_TRANSPORT, useExisting: service }],
    };
  }
}
