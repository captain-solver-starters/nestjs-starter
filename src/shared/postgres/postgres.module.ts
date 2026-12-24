import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@/shared/config/config.module.js';
import { ConfigService } from '@/shared/config/config.service.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => config.getPostgresConfig(),
    }),
  ],
})
export class PostgresModule {}
