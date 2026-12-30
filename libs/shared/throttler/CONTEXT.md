# `libs/shared/throttler`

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
const catsEnvSchema = z.object({
  THROTTLER_CATS_CREATE_LIMIT: throttlerLimitSchema.default(10),
  THROTTLER_CATS_CREATE_TTL_SECONDS: throttlerTtlSecondsSchema.default(3600),
});

export const catsThrottlerCreate: ThrottlerDefinition = {
  getLimits: () => {
    const env = catsEnvSchema.parse(process.env);
    return {
      limit: env.THROTTLER_CATS_CREATE_LIMIT,
      ttlSeconds: env.THROTTLER_CATS_CREATE_TTL_SECONDS,
    };
  },
};
```

## Client address

Limits count requests per IP address, so the module needs to know whether the app is behind a proxy. It reads `TRUST_PROXY` and passes it to the Express setting `trust proxy` when the application starts:

| `TRUST_PROXY`                        | Limits without `trackBy`      | Limits with `trackBy`      |
| ------------------------------------ | ----------------------------- | -------------------------- |
| Not set                              | Off                           | Per field only             |
| `0`, no proxy                        | Per address of the connection | Per that address and field |
| Address, subnet or number of proxies | Per client address            | Per that address and field |

Always set `TRUST_PROXY` in production: without it, the application starts with the limits per IP address off. In tests of limits per IP address, set it to `0` with `vi.stubEnv()` before `app.init()`.

The setting applies to the whole application: it also changes `req.protocol`, `req.host` and `req.hostname`. The module works only with the Express adapter.

## Rules

- Keep the limits of a feature that come from environment variables in its `<feature>.config.ts`, next to its other variables.
