import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { ThrottlerModule as NestThrottlerModule } from '@nestjs/throttler';
import { ConfigModule } from '@/shared/config/config.module.js';
import { ThrottlerService } from './throttler.service.js';

@Module({
  imports: [
    NestThrottlerModule.forRootAsync({
      imports: [ConfigModule, DiscoveryModule],
      useClass: ThrottlerService,
    }),
  ],
  exports: [NestThrottlerModule],
})
export class ThrottlerModule {}
