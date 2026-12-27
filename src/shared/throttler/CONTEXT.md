# `src/shared/throttler`

A thin wrapper around `@nestjs/throttler`. Features describe their limits in `@UseThrottle()`, and the module finds, validates and applies them.

## Usage

| Goal                   | What to write                                          |
| ---------------------- | ------------------------------------------------------ |
| No limit               | Nothing                                                |
| Default limit          | `@UseGuards(ThrottlerGuard)` on the controller         |
| Own limits for a route | The same guard, and `@UseThrottle([...])` on the route |

`@UseThrottle()` requires at least one throttler. Without arguments or with an empty array, it throws, and the application does not start.

Import `ThrottlerModule` in the feature, protect the controller with `ThrottlerGuard`, and describe the limits on a route or a controller:

```typescript
@UseThrottle([{ getLimits: () => ({ limit: 20, ttlSeconds: 60 }) }])
```

To take the limits from environment variables, validate them in the config of the feature with `throttlerLimitSchema` and `throttlerTtlSecondsSchema`, and read them in `getLimits`:

```typescript
const authEnvSchema = z.object({
  THROTTLER_SIGN_UP_LIMIT: throttlerLimitSchema.default(10),
  THROTTLER_SIGN_UP_TTL_SECONDS: throttlerTtlSecondsSchema.default(3600),
});

export const authThrottlerSignUp: ThrottlerDefinition = {
  getLimits: () => {
    const env = authEnvSchema.parse(process.env);
    return {
      limit: env.THROTTLER_SIGN_UP_LIMIT,
      ttlSeconds: env.THROTTLER_SIGN_UP_TTL_SECONDS,
    };
  },
};
```

## Rules

- Keep the limits of a feature that come from environment variables in its `<feature>.config.ts`, next to its other variables, such as `authThrottlerSignInByIp` in `src/features/auth/auth.config.ts`.
