import { Reflector } from '@nestjs/core';
import { defaultThrottler } from './throttler.config.js';
import { UseThrottle } from './throttler.decorator.js';

describe('UseThrottle', () => {
  it('stores throttlers on the handler', () => {
    class TestController {
      @UseThrottle([defaultThrottler])
      handle(this: void) {}
    }

    expect(
      new Reflector().get(UseThrottle, TestController.prototype.handle),
    ).toEqual([defaultThrottler]);
  });

  it.each([
    ['without arguments', undefined],
    ['with an empty array', [] as never],
  ])('throws %s', (_name, throttlers) => {
    expect(() => {
      class TestController {
        @UseThrottle(throttlers)
        handle() {}
      }
      return TestController;
    }).toThrow('requires at least one throttler');
  });
});
