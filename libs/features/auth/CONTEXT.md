# `libs/features/auth`

Signs users in and answers one question for the other features: who is making the request. The folder holds several features, and each has its own `index.ts`.

| Folder                   | What it does                                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `core/auth-core`         | Configures [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication) and connects the other modules |
| `methods/auth-password`  | Verifies an email and a password                                                                                      |
| `transports/auth-cookie` | `cookieTransport`, type `cookie`: a session cookie, the `cookie_sessions` table                                       |
| `transports/auth-bearer` | `bearerTransport`, type `bearer`: an access token and a refresh token, the `bearer_refresh_tokens` table              |

A method proves who the user is. A transport keeps the user signed in after that: it issues the cookie or the tokens, checks them on every request, and revokes them. A bridge connects a method to one type of transport and adds the sign-in route for it. `auth-core` knows none of them: methods and transports import it, and it does not import them.

`methods/auth-password` holds three modules. `AuthPasswordModule` signs users up and verifies passwords, and knows nothing about transports. `AuthPasswordCookieModule` and `AuthPasswordBearerModule` in `bridges/` import it, and each is a bridge to one type of transport. Only the bridges are exported. The application chooses the transports:

```typescript
@Module({
  imports: [AuthPasswordCookieModule.register(cookieTransport), AuthPasswordBearerModule.register(bearerTransport)],
})
export class AuthSetupModule {}
```

`auth/index.ts` exports only what other features need: `AuthModule`, `@CurrentUser()`, `@CurrentUserClaims()` and the type `UserClaims`. The rest of `auth-core`, such as `AuthCoreService` and `COOKIE_TRANSPORT`, is for methods and transports. They are not exported from `auth/index.ts` either: otherwise a feature that needs one decorator would load all of them.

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
  create(@CurrentUser() user: UserWithRoles) {}

  @Get('feed')
  feed(@CurrentUserClaims() user: UserClaims) {}
}
```

The decorator on the parameter also decides how the guard authenticates the method:

| Parameter              | Value           | Access token               | Session cookie                        |
| ---------------------- | --------------- | -------------------------- | ------------------------------------- |
| `@CurrentUser()`       | `UserWithRoles` | Loads the user             | Loads the session and the user        |
| `@CurrentUserClaims()` | `{ id, roles }` | No queries to the database | No queries, except once in 15 minutes |
| Neither                | -               | Loads the user             | Loads the session and the user        |

For browsers, the first request to a method with `@CurrentUserClaims()` loads the session and the user, and sets a second cookie: a JWT with the user's id and roles, valid for 15 minutes. The next requests read it instead of the database. It works only together with the session cookie it was issued for.

## Rules

- Import `AuthModule`, not `AuthenticationModule` from `@nestjs/authentication`. `AuthModule` exports it already configured. Methods and transports import `AuthCoreModule` instead.
- Import `@CurrentUser()` from `@/features/auth`, not from `@nestjs/authentication`. The linter rejects the second one. Use only one of `@CurrentUser()` and `@CurrentUserClaims()` in a method. Using both stops the application from starting.
- Do not use `@CurrentUserClaims()` where a deleted user or a revoked role must lose access at once, such as admin routes.
- Sign users in with a `LoginTransport`, not `SignInService` or `TokenService`. The bearer transport also puts the roles in the access token.
- A provider registered with `AuthenticationRegistry` must check `AcceptUserClaims`, the mark `@CurrentUserClaims()` leaves on a method: one that loads the user skips marked methods, one that reads only the token skips all others.
- Put the guard on the controller, not on its methods. A new method is then closed until it gets `@Public()`.
