import { Reflector } from '@nestjs/core';
import type { ThrottlerDefinition } from './throttler.config.js';

export const UseThrottle = Reflector.createDecorator<
  [ThrottlerDefinition, ...ThrottlerDefinition[]]
>({
  transform: (definitions) => {
    if (!definitions?.length) {
      throw new Error(
        '@UseThrottle() requires at least one throttler. Remove it to apply the default limit.',
      );
    }
    return definitions;
  },
});
