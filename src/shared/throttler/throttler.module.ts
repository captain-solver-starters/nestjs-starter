import { Module, type OnModuleInit } from '@nestjs/common';
import { DiscoveryModule, HttpAdapterHost } from '@nestjs/core';
import type { ExpressAdapter } from '@nestjs/platform-express';
import { ThrottlerModule as NestThrottlerModule } from '@nestjs/throttler';
import { ConfigModule } from '@/shared/config';
import { readTrustProxy } from './throttler.config.js';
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
export class ThrottlerModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost<ExpressAdapter>) {}

  onModuleInit(): void {
    const trustProxy = readTrustProxy();
    if (trustProxy !== undefined) {
      this.adapterHost.httpAdapter?.set('trust proxy', trustProxy);
    }
  }
}
