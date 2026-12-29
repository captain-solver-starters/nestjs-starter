import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { UsersApiModule } from '@/features/users-api';
import { AuthSetupModule } from './auth-setup.module.js';

@Module({
  imports: [UsersApiModule, AuthSetupModule],
  providers: [{ provide: APP_PIPE, useClass: StandardSchemaValidationPipe }],
})
export class AppModule {}
