# `src/shared/permissions`

Registers [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization) once for all features that check permissions. Its guard is not global: routes outside the features that use it are not affected.

## Usage

Describe the permissions in a policy:

```typescript
@Policy()
export class CatsPolicy {
  view(user: UserWithRoles | null): boolean {
    return user !== null;
  }

  delete(user: UserWithRoles | null): boolean {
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
- The guard reads the user that authentication puts into the request, so the application must also import `AuthModule`.
