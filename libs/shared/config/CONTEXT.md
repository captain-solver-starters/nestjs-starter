# `libs/shared/config`

A thin wrapper around `@nestjs/config`. It loads `.env` and registers the configs that other modules define.

## Why this wrapper exists

Config is not global. We want stronger isolation between modules, so `ConfigModule` is imported only where it is needed, and a module can inject only the configs it registers with `forFeature()`.

## Usage

```typescript
DrizzleModule.forRootAsync({
  name: 'postgres',
  imports: [ConfigModule.forFeature(drizzlePostgresConfig)],
  inject: [drizzlePostgresConfig.KEY],
  useFactory: (connection: ConfigType<typeof drizzlePostgresConfig>) => ({
    drizzle,
    connection,
    relations,
  }),
}),
```
