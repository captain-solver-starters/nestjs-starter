# `libs/features/auth`

Signs users in and answers one question for the other features: who is making the request. The folder holds several modules, and each has its own `index.ts`.

| Module                    | What it does                                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `core/auth-core`          | Configures [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication) and connects the other modules |
| `methods/auth-password`   | Verifies an email and a password                                                                                      |
| `transports/auth-session` | `cookieSessionTransport`, type `session`: a cookie, the `sessions` table                                              |
| `transports/auth-jwt`     | `jwtTransport`, type `token`: an access token and a refresh token, the `refresh_tokens` table                         |

A method proves who the user is. A transport remembers the sign-in. `auth-core` knows neither: methods and transports import it, and it does not import them.

`auth/index.ts` exports only what other features need: `AuthModule`, `@CurrentFullUser()`, `@CurrentTokenUser()` and the types `TokenUser` and `LoginTransports`. The rest of `auth-core`, such as `AuthCoreService` and `SESSION_TRANSPORT`, is for methods and transports. They are not exported from `auth/index.ts` either: otherwise a feature that needs one decorator would load all of them.

`AuthModule` re-exports `AuthCoreModule`, so that other features do not depend on how this folder is organized inside.

## Usage

**A controller without `AuthenticationGuard` is open to everyone.** The guard is not global, and nothing warns about a missing one.

To require a signed-in user, import `AuthModule` in the feature and put the guard on the controller:

```typescript
@Module({
  imports: [AuthModule],
  controllers: [CatsController],
})
export class CatsModule {}
```

```typescript
@Controller('cats')
@UseGuards(AuthenticationGuard)
export class CatsController {
  @Public()
  @Get()
  findMany() {}

  @Post()
  create(@CurrentFullUser() user: UserWithRoles) {}

  @Get('feed')
  feed(@CurrentTokenUser() user: TokenUser) {}
}
```

The decorator on the parameter also decides how the guard authenticates the method:

| Parameter             | Value           | Access token               | Session cookie                        |
| --------------------- | --------------- | -------------------------- | ------------------------------------- |
| `@CurrentFullUser()`  | `UserWithRoles` | Loads the user             | Loads the session and the user        |
| `@CurrentTokenUser()` | `{ id, roles }` | No queries to the database | No queries, except once in 15 minutes |
| Neither               | -               | Loads the user             | Loads the session and the user        |

For browsers, the first request to a method with `@CurrentTokenUser()` loads the session and the user, and sets a second cookie: a JWT with the user's id and roles, valid for 15 minutes. The next requests read it instead of the database. It works only together with the session cookie it was issued for.

## Rules

- Import `AuthModule`, not `AuthenticationModule` from `@nestjs/authentication`. `AuthModule` exports it already configured. Methods and transports import `AuthCoreModule` instead.
- Use `@CurrentFullUser()` and `@CurrentTokenUser()` instead of `@CurrentUser()` from `@nestjs/authentication`, and only one of them in a method. Using both stops the application from starting.
- Do not use `@CurrentTokenUser()` where a deleted user or a revoked role must lose access at once, such as admin routes.
- Sign users in with a `LoginTransport`, not `SignInService` or `TokenService`. The token transport also puts the roles in the access token.
- A provider registered with `AuthenticationRegistry` must check `AcceptTokenUser`, the mark `@CurrentTokenUser()` leaves on a method: one that loads the user skips marked methods, one that reads only the token skips all others.
- Put the guard on the controller, not on its methods. A new method is then closed until it gets `@Public()`.
