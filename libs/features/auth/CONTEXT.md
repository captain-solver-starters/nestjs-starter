# `libs/features/auth`

Signs users in and answers one question for the other features: who is making the request. The folder holds several features, and each has its own `index.ts`.

| Folder                   | What it does                                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `core/auth-core`         | Configures [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication) and connects the other modules |
| `core/auth-oidc`         | Signs users in through identity providers, the `oidc_accounts` and `oidc_states` tables                               |
| `core/auth-handoff`      | Passes a sign-in from a browser to a mobile application with a one-time code, the `auth_handoffs` table               |
| `methods/auth-password`  | Verifies an email and a password                                                                                      |
| `methods/auth-google`    | Describes Google to `core/auth-oidc`: its credentials and where its profile keeps the name                            |
| `methods/auth-github`    | The same for GitHub, which has one field for the whole name                                                           |
| `methods/auth-telegram`  | The same for Telegram, which never sends an email                                                                     |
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

After a sign-up, `AuthPasswordModule` emits the event `auth-password.signed-up` with the user's id and email through [`shared/event-emitter`](../../shared/event-emitter/CONTEXT.md). Nothing listens to it yet: it is the place to connect a feature that sends an email to confirm the address. Identity providers do not emit it.

`core/auth-oidc` holds everything that identity providers share: the routes, the accounts, the logins in progress. A method such as `auth-google` is a module with the `@OidcIdentityProvider()` decorator, and `auth-oidc` finds the imported ones by it. `AuthGoogleModule` imports `AuthOidcModule` and knows nothing about transports. Its bridges, `AuthGoogleCookieModule` for browsers and `AuthGoogleBearerModule` for mobile applications, carry the `@OidcBridge()` decorator, and only they are exported:

```typescript
@Module({
  imports: [AuthGoogleCookieModule.register(cookieTransport), AuthGoogleBearerModule.register(bearerTransport)],
})
export class AuthSetupModule {}
```

The bearer bridges also import `core/auth-handoff`. It is not a transport: it delivers the result of a sign-in once, and the bearer transport, which it gets from `AuthCoreService`, keeps the user signed in. Without these bridges the application needs neither its table nor `AUTH_HANDOFF_REDIRECT_URIS`.

The routes are shared, so `auth-oidc` answers 404 for a provider without the bridge a route needs.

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

## Identity providers

| Route                                | What it does                                                                                               |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `GET /auth/oidc/:provider/login`     | Redirects a browser to the provider. `?redirectTo=/path` sets where to return, `?link=true` links accounts |
| `GET /auth/oidc/:provider/login/app` | The same for an application: `redirectUri`, `codeChallenge` and an optional `state`                        |
| `GET /auth/oidc/:provider/callback`  | Signs a browser in with a session cookie, or returns to the application with a one-time code               |
| `POST /auth/token/exchange`          | Exchanges `code` and `codeVerifier` for an access token and a refresh token                                |

Open the login route as a page, not with `fetch()`. Register `<AUTH_OIDC_CALLBACK_ORIGIN>/auth/oidc/google/callback` as the redirect URI in the Google console, the same with `github` in the GitHub OAuth App, and with `telegram` among the Allowed URLs of the bot (`@BotFather`, Login Widget), which also shows the client id and secret. Without `redirectTo` the browser returns to `AUTH_OIDC_REDIRECT_AFTER_LOGIN`.

A failed callback returns to `AUTH_OIDC_REDIRECT_AFTER_ERROR` with a code in `?error=`, and the reason goes to the log:

| Code                   | What happened                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `access_denied`        | The user cancelled the sign-in                                                           |
| `login_expired`        | The login is unknown, already used, older than 10 minutes, or started in another browser |
| `account_refused`      | The identity to link belongs to another user                                             |
| `provider_unavailable` | The provider did not answer                                                              |
| `login_failed`         | Anything else, such as wrong credentials of the application                              |

The login routes answer with JSON when they fail.

An account is found by the provider and the user's id there, never by email: nobody confirms the emails of `auth-password`, so a person who uses both a password and Google gets two users. To get one, they sign in and open the login route with `?link=true`.

`oidc_accounts.email` holds the address only if the provider verified it, and is updated on every sign-in. Telegram has no emails, so it is always empty there.

`oidc_accounts.provider_user_id` holds the user's id in the API of the provider when it differs from `subject`. Only Telegram fills it, with the id that the Bot API takes as `chat_id` in a private chat. Look accounts up by `subject`, not by it.

### Mobile applications

1. The application makes a random `codeVerifier` (43 characters, base64url of 32 bytes), and opens `login/app` in the system browser with `codeChallenge`, the base64url SHA-256 of it.
2. The callback returns to `redirectUri` with `code` and `state`, or with `error` and `state`. The application checks that `state` is its own.
3. The application sends `code` and `codeVerifier` to `POST /auth/token/exchange`. The code works once, for 5 minutes.

`AUTH_HANDOFF_REDIRECT_URIS` lists the allowed values of `redirectUri`, separated by commas and matched exactly. Prefer `https` links that the application has claimed (Universal Links, App Links): any application can register a custom scheme.

No session is created, and a user signed in to the website in the same browser stays signed in. `HandoffService` issues tokens without roles, so the exchange refreshes them at once: `@CurrentUserClaims()` needs the roles.

## Rules

- Import `AuthModule`, not `AuthenticationModule` from `@nestjs/authentication`. `AuthModule` exports it already configured. Methods and transports import `AuthCoreModule` instead.
- Import `@CurrentUser()` from `@/features/auth`, not from `@nestjs/authentication`. The linter rejects the second one. Use only one of `@CurrentUser()` and `@CurrentUserClaims()` in a method. Using both stops the application from starting.
- Do not use `@CurrentUserClaims()` where a deleted user or a revoked role must lose access at once, such as admin routes.
- `AuthOidcModule` has no `register()`: every identity provider imports the same module, and a dynamic one would be created once per provider.
- An application with identity providers and only bearer bridges must also import `cookieTransport.module`. `@nestjs/authentication` requires a session store for them in production, even though no session is created.
- Sign users in with a `LoginTransport`, not `SignInService` or `TokenService`. The bearer transport also puts the roles in the access token.
- A provider registered with `AuthenticationRegistry` must check `AcceptUserClaims`, the mark `@CurrentUserClaims()` leaves on a method: one that loads the user skips marked methods, one that reads only the token skips all others.
- Put the guard on the controller, not on its methods. A new method is then closed until it gets `@Public()`.
