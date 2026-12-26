# `src/db`

`src/db` is where the Drizzle relations of all features come together into one object and one type, `Database`.

It is a plain TypeScript layer, not a NestJS module. The connection is created in `src/shared/drizzle-postgres`.

| File           | Contents                                                          |
| -------------- | ----------------------------------------------------------------- |
| `relations.ts` | Merges the relations of every feature into one `relations` object |
| `database.ts`  | Derives the `Database` type from that object                      |

## Why this layer exists

Services query the database through one shared `db` object. For `db.query` to be typed across all features, `Database` must include the tables and relations of every feature:

```typescript
db.query.users.findFirst({ with: { identities: true } });
```

Drizzle has no entity classes to take this from. It infers everything from a single type, `typeof relations`:

```text
features/users/relations.ts ──┐
features/posts/relations.ts ──┼──► typeof relations ──► Database
features/.../relations.ts   ──┘
```

Unlike TypeORM, which can collect entity classes from the feature modules at runtime, Drizzle needs all relations when `drizzle()` is called. We merge them in one file, so that the compiler can also infer a single `Database` type (`src/db/database.ts`) from the result. NestJS modules cannot provide this type: the `imports` array of `@Module()` and `forRoot()` calls are runtime values passed to a decorator, and a decorator does not change the type of a class. That is why the relations are merged through ordinary TypeScript `import` statements, in a file that belongs to no feature.

The `relations` object is also used at runtime: `DrizzlePostgresModule` passes it to `drizzle()`, which uses it to build the SQL for `db.query`. One object serves both purposes, so the type always matches the actual configuration.

Only `db.query` needs this layer. `select`, `insert`, `update`, `delete`, joins, and migrations work even with an empty `relations` object:

```typescript
export const relations = {};
```

## Where we differ from the NestJS documentation

The [NestJS Drizzle guide](https://docs.nestjs.com/data/drizzle) keeps all tables in `src/db/schema.ts` and all relations in one `defineRelations()` call in `src/db/relations.ts`. For better modularity, we split both between the features:

|           | NestJS guide                                          | This project                                                     |
| --------- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| Tables    | `src/db/schema.ts`                                    | `src/features/<feature>/entities/*.entity.ts`                    |
| Relations | One `defineRelations()` call in `src/db/relations.ts` | `defineRelationsPart()` in `src/features/<feature>/relations.ts` |
| `src/db`  | Defines all tables and relations                      | Only merges the relations defined in features                    |

As a result, each feature owns its tables and relations, and `src/db` does not end up describing the schema of the whole application.

The `entities` folder also follows the layout that `nest g res <name>` generates, with `dto/` and `entities/` inside the feature. The generated entity file contains an empty class, which we replace with a Drizzle table definition.

## Is this a circular dependency?

No. The folders do point at each other (`features → shared → db → features`), but neither the NestJS modules nor the files form a cycle:

- **NestJS modules:** `UsersModule` imports `DrizzlePostgresModule`, which imports no feature module. `src/db` is not a module at all.
- **Files:** `src/db` imports only `relations.ts` from a feature, and that file imports only tables. Neither imports anything from `src/shared` or `src/db`, so the chain ends there.

So `src/shared` does depend on the features' tables and relations, but never on their modules or services. The first two rules below keep it that way.

## Rules

- `src/features/<feature>/relations.ts` imports only `src/features/<feature>/entities/*.entity.ts` files and `drizzle-orm`.
- `src/db/relations.ts` imports only `src/features/<feature>/relations.ts` files. Importing a feature's module or service here would create a real circular import: `users.module.ts → drizzle-postgres.module.ts → db/relations.ts → users.module.ts`.
- Define all relations of a table in the feature whose `entities` folder contains that table. `src/db/relations.ts` spreads the relations objects into one, and object spread is shallow: if two of them have the same key (e.g. `users`), the later value silently replaces the earlier one.
- A table without relations still needs an empty key in its feature's `defineRelationsPart()` result, for example `settings: {}`. Otherwise it is missing from `db.query`.
- Maintaining `src/db/relations.ts` is the price of using `db.query`. A project that does not use `db.query` anywhere, for example because its features are isolated and rarely need nested data, may leave the `relations` object empty (`{}`).
