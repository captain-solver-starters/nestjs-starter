import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ModulesContainer } from '@nestjs/core';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthCoreController } from './auth-core.controller.js';
import { collectAuthOptions } from './auth-core.options.js';
import { AuthCoreService } from './auth-core.service.js';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      globalGuard: false,
      isGlobal: false,
      inject: [ModulesContainer],
      useFactory: collectAuthOptions,
    }),
    ThrottlerModule,
  ],
  controllers: [AuthCoreController],
  providers: [AuthCoreService],
  exports: [AuthenticationModule, AuthCoreService],
})
export class AuthCoreModule {}
