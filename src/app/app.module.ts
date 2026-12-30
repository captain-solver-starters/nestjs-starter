import { Module } from '@nestjs/common';
import { UsersApiModule } from '@/features/users-api';
import { AuthSetupModule } from './auth-setup.module.js';

@Module({
  imports: [UsersApiModule, AuthSetupModule],
})
export class AppModule {}
