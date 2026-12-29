import { Module } from '@nestjs/common';
import { PermissionsModule } from '@/shared/permissions';
import { UsersModule } from '@/features/users';
import { AuthModule } from '@/features/auth';
import { UsersApiController } from './users-api.controller.js';
import { UsersPolicy } from './users.policy.js';

@Module({
  imports: [AuthModule, UsersModule, PermissionsModule],
  controllers: [UsersApiController],
  providers: [UsersPolicy],
})
export class UsersApiModule {}
