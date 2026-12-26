import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { UsersModule } from '@/features/users/users.module.js';
import { IdentitiesModule } from '@/features/identities/identities.module.js';
import { AuthModule } from '@/features/auth/auth.module.js';
import { ConfigModule } from '@/shared/config/config.module.js';
import { appConfig } from './app.config.js';

@Module({
  imports: [
    ConfigModule.forFeature(appConfig),
    UsersModule,
    IdentitiesModule,
    AuthModule,
  ],
  providers: [{ provide: APP_PIPE, useClass: StandardSchemaValidationPipe }],
})
export class AppModule {}
