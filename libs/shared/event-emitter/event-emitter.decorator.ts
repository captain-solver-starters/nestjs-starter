import { OnEvent as NestOnEvent } from '@nestjs/event-emitter';
import type { EventMap, EventName } from './event-emitter.types.js';

export const OnEvent =
  <K extends EventName>(name: K) =>
  <M extends (event: EventMap[K]) => void | Promise<void>>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<M>,
  ): void => {
    NestOnEvent(name)(target, key, descriptor);
  };
