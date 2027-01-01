import { Module } from '@nestjs/common';
import { EventEmitterModule as NestEventEmitterModule } from '@nestjs/event-emitter';
import { EventEmitterService } from './event-emitter.service.js';

@Module({
  imports: [NestEventEmitterModule.forRoot({ global: false })],
  providers: [EventEmitterService],
  exports: [EventEmitterService],
})
export class EventEmitterModule {}
