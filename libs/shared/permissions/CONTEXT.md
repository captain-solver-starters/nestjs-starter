# `libs/shared/permissions`

Registers [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization) once for all features that check permissions. Its guard is not global: routes outside the features that use it are not affected.

## Usage

Describe the permissions in a policy:

```typescript
interface User {
  roles: string[];
}

@Policy()
export class CatsPolicy {
  view(user: User | null): boolean {
    return user !== null;
  }

  delete(user: User | null): boolean {
    return user?.roles.includes('admin') ?? false;
  }
}
```

Protect the controller:

```typescript
@Controller('cats')
@UseGuards(AuthorizationGuard)
export class CatsController {
  @Can(CatsPolicy, 'view')
  @Get()
  findMany() {}

  @Can(CatsPolicy, 'delete')
  @Delete(':id')
  remove() {}
}
```

`AuthorizationGuard` needs `request.user`: list the guard that sets it first.

Import `PermissionsModule` in the feature and register the policy:

```typescript
@Module({
  imports: [PermissionsModule],
  controllers: [CatsController],
  providers: [CatsPolicy],
})
export class CatsModule {}
```

`@Can` also works on the whole controller. When both the class and the method have it, both checks must pass.

## Rules

- Import `PermissionsModule`, not `AuthorizationModule` from `@nestjs/authorization`. Every `forRoot()` call creates another instance of that module.
- Put `@UseGuards(AuthorizationGuard)` on the controller, not on its methods. A method without `@Can` is then closed. Without the guard, `@Can` is not enforced, and the application only logs an error at startup.
- Keep a policy in the feature whose routes it protects.
- This module does not authenticate anyone. `AuthorizationGuard` reads `request.user`, so the guard that sets it must run first: list it before `AuthorizationGuard` in `@UseGuards()`. Without it, policies receive `null`, as for a guest.
