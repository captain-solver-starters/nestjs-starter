import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { PostgresModule } from '@/shared/postgres/postgres.module.js';
import { RedisModule } from '@/shared/redis/redis.module.js';

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: { absoluteTtl: '14d', idleTtl: '3d' },
    }),
    PostgresModule,
    RedisModule,
  ],
  providers: [{ provide: APP_PIPE, useClass: StandardSchemaValidationPipe }],
})
export class AppModule {}
