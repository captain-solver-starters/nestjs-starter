import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { EventMap, EventName } from './event-emitter.types.js';

@Injectable()
export class EventEmitterService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  emit<K extends EventName>(name: K, event: EventMap[K]): void {
    this.eventEmitter.emit(name, event);
  }
}
