import { Injectable, type ExecutionContext } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import {
  DEFAULT_IPV6_SUBNET_PREFIX,
  normalizeIp,
  seconds,
  type ThrottlerModuleOptions,
  type ThrottlerOptions,
  type ThrottlerOptionsFactory,
} from '@nestjs/throttler';
import { z } from 'zod';
import {
  defaultThrottler,
  throttlerLimitSchema,
  throttlerTtlSecondsSchema,
  type ThrottlerDefinition,
  type ThrottlerLimits,
} from './throttler.config.js';
import { UseThrottle } from './throttler.decorator.js';

interface ResolvedThrottler extends ThrottlerLimits {
  definition: ThrottlerDefinition;
}

const throttlerLimitsSchema = z.object({
  limit: throttlerLimitSchema,
  ttlSeconds: throttlerTtlSecondsSchema,
});

const isSame = (a: ResolvedThrottler, b: ResolvedThrottler): boolean =>
  a.limit === b.limit &&
  a.ttlSeconds === b.ttlSeconds &&
  a.definition.trackBy === b.definition.trackBy;

export const resolveThrottlers = (
  definitions: ThrottlerDefinition[],
): ResolvedThrottler[] => {
  const shared = new Map<string, ResolvedThrottler>();
  return [...new Set([defaultThrottler, ...definitions])]
    .map((definition) => ({
      definition,
      ...throttlerLimitsSchema.parse(definition.getLimits()),
    }))
    .filter((throttler) => {
      const { key } = throttler.definition;
      if (key === undefined) {
        return true;
      }
      const existing = shared.get(key);
      if (existing && !isSame(existing, throttler)) {
        throw new Error(
          `Throttler "${key}" is defined more than once with different options`,
        );
      }
      shared.set(key, throttler);
      return !existing;
    });
};

const getName = (definition: ThrottlerDefinition): string =>
  definition === defaultThrottler ? 'default' : (definition.key ?? 'route');

const readField = (body: unknown, field: string): string | undefined => {
  const value = (body as Record<string, unknown> | undefined)?.[field];
  return typeof value === 'string' ? value.trim().toLowerCase() : undefined;
};

const isIpKnown = (request: Record<string, any>): boolean =>
  request.app.get('trust proxy') !== false;

@Injectable()
export class ThrottlerService implements ThrottlerOptionsFactory {
  constructor(
    private readonly discovery: DiscoveryService,
    private readonly scanner: MetadataScanner,
    private readonly reflector: Reflector,
  ) {}

  createThrottlerOptions(): ThrottlerModuleOptions {
    const controllers = this.discovery
      .getControllers()
      .map(({ metatype }) => metatype);
    return {
      throttlers: resolveThrottlers(this.findDefinitions()).map(
        (throttler, index) =>
          this.createThrottler(throttler, index, controllers),
      ),
    };
  }

  private findDefinitions(): ThrottlerDefinition[] {
    return this.discovery.getControllers().flatMap(({ metatype }) => {
      if (!metatype) {
        return [];
      }
      const handlers = this.scanner
        .getAllMethodNames(metatype.prototype)
        .map((name) => metatype.prototype[name]);
      return [metatype, ...handlers].flatMap(
        (target) => this.reflector.get(UseThrottle, target) ?? [],
      );
    });
  }

  private createThrottler(
    { definition, limit, ttlSeconds }: ResolvedThrottler,
    index: number,
    controllers: unknown[],
  ): ThrottlerOptions {
    const { key, trackBy } = definition;
    const throttler: ThrottlerOptions = {
      name: getName(definition),
      limit,
      ttl: seconds(ttlSeconds),
      skipIf: (context) =>
        !this.isUsed(definition, context) ||
        !isIpKnown(context.switchToHttp().getRequest()),
      generateKey: (context, tracker) => {
        if (key !== undefined) {
          return JSON.stringify(['shared', key, tracker]);
        }
        const controller = context.getClass();
        return JSON.stringify([
          'route',
          index,
          controllers.indexOf(controller),
          controller.name,
          context.getHandler().name,
          tracker,
        ]);
      },
    };
    if (!trackBy) {
      return throttler;
    }
    return {
      ...throttler,
      skipIf: (context) =>
        !this.isUsed(definition, context) ||
        !readField(context.switchToHttp().getRequest().body, trackBy),
      getTracker: (request) => {
        const field = readField(request.body, trackBy);
        return isIpKnown(request)
          ? `${normalizeIp(request.ip, DEFAULT_IPV6_SUBNET_PREFIX)}:${field}`
          : `${field}`;
      },
    };
  }

  private isUsed(
    definition: ThrottlerDefinition,
    context: ExecutionContext,
  ): boolean {
    const used = this.reflector.getAllAndOverride(UseThrottle, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [defaultThrottler];
    return definition.key === undefined
      ? used.includes(definition)
      : used.some(({ key }) => key === definition.key);
  }
}
