# `src/features/auth`

Configures [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication): stores sessions and refresh tokens in Postgres, and loads the current user with their roles on every request.

It does not know how a user proves who they are. Each way to sign in is a separate feature on top of this one, such as `src/features/auth-email-password`, which verifies the credentials and then calls `SignInService` or `TokenService`.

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
}
```

The guard accepts both a session cookie and an access token.

| Who may call the route            | What to write                                                                                               |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Everyone                          | No guard, or `@Public()` on a method of a guarded controller                                                |
| Any signed-in user                | `@UseGuards(AuthenticationGuard)`                                                                           |
| Signed-in users with a permission | `@UseGuards(AuthenticationGuard, AuthorizationGuard)` and `@Can()`, see `src/shared/permissions/CONTEXT.md` |

## Rules

- Import `AuthModule`, not `AuthenticationModule` from `@nestjs/authentication`. `AuthModule` exports it already configured.
- Put the guard on the controller, not on its methods. A new method is then closed until it gets `@Public()`.
