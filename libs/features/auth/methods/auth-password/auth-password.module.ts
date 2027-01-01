import { Module } from '@nestjs/common';
import { AuthCoreModule } from '@/features/auth/core/auth-core';
import { UsersModule } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { EventEmitterModule } from '@/shared/event-emitter';
import { ThrottlerModule } from '@/shared/throttler';
import { AuthPasswordController } from './auth-password.controller.js';
import { AuthPasswordService } from './auth-password.service.js';
import { authPasswordRelations } from './auth-password.relations.js';

@Module({
  imports: [
    AuthCoreModule,
    UsersModule,
    DrizzlePostgresModule.forFeature(authPasswordRelations),
    EventEmitterModule,
    ThrottlerModule,
  ],
  controllers: [AuthPasswordController],
  providers: [AuthPasswordService],
  exports: [AuthPasswordService],
})
export class AuthPasswordModule {}
