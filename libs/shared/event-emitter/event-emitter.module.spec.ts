import { Injectable, Module } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { EventEmitterModule, EventEmitterService, OnEvent } from '@/shared/event-emitter';

interface CatEvent {
  catId: string;
}

const adopted = 'cats.adopted' as never;
const returned = 'cats.returned' as never;

@Injectable()
class CatsListener {
  readonly adopted: CatEvent[] = [];

  @OnEvent(adopted)
  async onCatAdopted(event: CatEvent): Promise<void> {
    this.adopted.push(event);
  }
}

@Module({ imports: [EventEmitterModule], providers: [CatsListener] })
class CatsListenerModule {}

@Module({ imports: [EventEmitterModule] })
class CatsModule {}

describe('EventEmitterModule', () => {
  let moduleFixture: TestingModule;

  beforeEach(async () => {
    moduleFixture = await Test.createTestingModule({ imports: [CatsModule, CatsListenerModule] }).compile();
    await moduleFixture.init();
  });

  afterEach(async () => {
    await moduleFixture?.close();
  });

  it('delivers an event only to the listeners of its name', () => {
    const emitter = moduleFixture.get(EventEmitterService, { strict: false });

    emitter.emit(returned, { catId: '2' } as never);
    emitter.emit(adopted, { catId: '1' } as never);

    expect(moduleFixture.get(CatsListener, { strict: false }).adopted).toEqual([{ catId: '1' }]);
  });
});
