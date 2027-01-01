import { Module } from '@nestjs/common';
import { AuthCookieModule } from '@/features/auth/transports/auth-cookie';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthPasswordModule } from '../../auth-password.module.js';
import { AuthPasswordCookieController } from './auth-password-cookie.controller.js';

@Module({
  imports: [AuthPasswordModule, AuthCookieModule, ThrottlerModule],
  controllers: [AuthPasswordCookieController],
})
export class AuthPasswordCookieModule {}
