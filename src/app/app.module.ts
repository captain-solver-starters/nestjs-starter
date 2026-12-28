import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '@/shared/config';
import { appConfig } from './app.config.js';

@Module({
  imports: [ConfigModule.forFeature(appConfig)],
  providers: [{ provide: APP_PIPE, useClass: StandardSchemaValidationPipe }],
})
export class AppModule {}
