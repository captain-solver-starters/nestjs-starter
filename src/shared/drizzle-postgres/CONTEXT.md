# `src/shared/drizzle-postgres`

Connects the application to Postgres and gives each feature a `db` object that knows only the relations of that feature and of the features it depends on.

There is no global list of tables or relations. How far `db.query` can reach follows the dependencies between features:

```text
users               ──► users, roles, userRoles
auth                ──► the above + sessions, refreshTokens
auth-email-password ──► the above + emailPasswordCredentials
```

## Usage

Define the relations of the feature, add those of the features it depends on if you need them, and export the database type:

```typescript
const ownRelations = defineRelationsPart({ sessions, users }, (r) => ({
  sessions: {
    user: r.one.users({ from: r.sessions.userId, to: r.users.id }),
  },
}));

export const authRelations = { ...usersRelations, ...ownRelations };

export type AuthDatabase = Database<typeof authRelations>;
```

Register them in the feature module:

```typescript
@Module({
  imports: [UsersModule, DrizzlePostgresModule.forFeature(authRelations)],
})
export class AuthModule {}
```

Inject the database:

```typescript
constructor(@InjectDrizzle() private readonly db: AuthDatabase) {}
```

## How it works

`forFeature()` is our own method: `@nestjs/drizzle` has only `forRoot()`. `DrizzleModule.forRootAsync()` opens one connection pool under the name `postgres`, handles its errors, and closes it on shutdown. `forFeature()` calls `drizzle()` on that same pool with the relations of the feature, so more features do not mean more pools.

`getDrizzleToken()` has a different value in each feature. In tests that start the whole application, use `getDrizzleToken('postgres')`, which is the connection without relations.

## Transactions

A service that takes part in a transaction of another feature accepts a `DatabaseExecutor`. A dependent feature can pass its `tx` to the features it depends on, because its relations include theirs:

```typescript
this.db.transaction((tx) => this.usersService.create(newUser, tx));
```

## Rules

- Define all relations of a table only in the feature that owns the table.
- A table without relations still needs an empty key, for example `settings: {}`. If the feature has no relations at all, use `defineRelationsPart({ settings })`.
- Include the relations of another feature only if you need them: your `db.query` loads its tables, for example `with: { user: true }`, or you pass your `tx` to its services. If you use neither, your own relations are enough. TypeScript does not always catch a missing one: such a `with` compiles but fails at runtime, so it is worth covering with an e2e test.
- The boundary covers only `db.query`. `select`, `insert`, `update`, and `delete` work with any imported table.
