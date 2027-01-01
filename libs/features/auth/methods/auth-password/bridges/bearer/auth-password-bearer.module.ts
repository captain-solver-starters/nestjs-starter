import { Module } from '@nestjs/common';
import { AuthBearerModule } from '@/features/auth/transports/auth-bearer';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthPasswordModule } from '../../auth-password.module.js';
import { AuthPasswordBearerController } from './auth-password-bearer.controller.js';

@Module({
  imports: [AuthPasswordModule, AuthBearerModule, ThrottlerModule],
  controllers: [AuthPasswordBearerController],
})
export class AuthPasswordBearerModule {}
