import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ConfigService } from './config.service.js';
import { envSchema } from './env.schema.js';

@Module({
  imports: [NestConfigModule.forRoot({ validationSchema: envSchema })],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
