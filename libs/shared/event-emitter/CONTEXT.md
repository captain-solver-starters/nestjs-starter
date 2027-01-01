# `libs/shared/event-emitter`

Registers [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events) once for all features that emit events or listen to them. A feature announces what happened and does not know who reacts.

## Why this wrapper exists

`EventEmitter2` takes any string and any arguments, and `@OnEvent()` from `@nestjs/event-emitter` does not look at the parameter of the method. Here the interface `EventMap` connects the name of an event to its type, and `emit()` and `@OnEvent()` of this module check both against it. The interface is empty in this module: every feature adds its own events to it, so this module does not know about features.

## Usage

Describe the event in `<feature>.events.ts` of the feature that emits it, and add it to `EventMap`:

```typescript
export interface CatAdoptedEvent {
  catId: string;
}

declare module '@/shared/event-emitter' {
  interface EventMap {
    'cats.adopted': CatAdoptedEvent;
  }
}
```

Export the types from the `index.ts` of that feature:

```typescript
export type * from './cats.events.js';
```

Import `EventEmitterModule` in the feature and emit the event:

```typescript
@Injectable()
export class CatsService {
  constructor(private readonly eventEmitter: EventEmitterService) {}

  async adopt(catId: string): Promise<void> {
    await this.db.transaction(async (tx) => {});
    this.eventEmitter.emit('cats.adopted', { catId });
  }
}
```

Listen to it in a provider of another feature, which also imports `EventEmitterModule`:

```typescript
import type { CatAdoptedEvent } from '@/features/cats';
import { OnEvent } from '@/shared/event-emitter';

@Injectable()
export class CatsMailListener {
  @OnEvent('cats.adopted')
  async onCatAdopted({ catId }: CatAdoptedEvent): Promise<void> {}
}
```

## Rules

- Import `EventEmitterModule` from `@/shared/event-emitter`, not from `@nestjs/event-emitter`. Every `forRoot()` call creates another emitter, and its listeners do not receive the events of the first one.
- Import `@OnEvent()` from `@/shared/event-emitter`, not from `@nestjs/event-emitter`. The linter rejects the second one.
- Use `EventEmitterService`, not `EventEmitter2`. The module does not export `EventEmitter2`.
- Write the type of the parameter in a listener: TypeScript does not infer it from the decorator, only checks it. Import it from the feature that emits the event: this import also makes the name of the event known to the compiler.
- Start the name of an event with the name of its feature. Two features that add the same name with different types do not compile, but with the same type they receive each other's events.
- Emit after the transaction, not inside it. Otherwise listeners react to changes that may be rolled back.
- Name an event after what happened, `cats.adopted`, not after what a listener should do, `cats.send-email`.
- Events stay in the memory of one process: `bg` does not receive the events of `api`, and an event is lost if the process stops before its listeners finish. When an event must not be lost, use [`@nestjs/outbox`](https://docs.nestjs.com/reliability/outbox).
- `emit()` does not wait for asynchronous listeners. An error in an `@OnEvent()` method goes to the log, not to the code that emitted the event.
- Do not emit before the application has started: listeners are registered in `onApplicationBootstrap()`.
