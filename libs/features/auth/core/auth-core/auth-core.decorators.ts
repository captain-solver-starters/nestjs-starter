import { applyDecorators, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { Authenticate, CurrentUser as LibraryCurrentUser } from '@nestjs/authentication';
import { Reflector } from '@nestjs/core';
import type { UserWithRoles } from '@/features/users';
import type { UserClaims } from './auth-core.types.js';

export const AcceptUserClaims = Reflector.createDecorator<true>();

const usedDecorators = new WeakMap<object, string>();

const createUserDecorator =
  (name: string, readUser: () => ParameterDecorator, authenticate: MethodDecorator) =>
  (): ParameterDecorator =>
  (target, key, index) => {
    const descriptor = key === undefined ? undefined : Object.getOwnPropertyDescriptor(target, key);
    if (key === undefined || !descriptor) {
      throw new Error(`@${name}() can only be used on a method parameter`);
    }
    const used = usedDecorators.get(descriptor.value);
    if (used && used !== name) {
      throw new Error(
        `${target.constructor.name}.${String(key)}() uses both @${used}() and @${name}(). Keep one of them.`,
      );
    }
    usedDecorators.set(descriptor.value, name);
    readUser()(target, key, index);
    authenticate(target, key, descriptor);
  };

const readUserClaims = createParamDecorator((_: unknown, context: ExecutionContext): UserClaims | null => {
  const { user } = context.switchToHttp().getRequest<{ user?: UserWithRoles | UserClaims | null }>();
  return user ? { id: user.id, roles: user.roles } : null;
});

export const CurrentUserClaims = createUserDecorator(
  'CurrentUserClaims',
  readUserClaims,
  applyDecorators(AcceptUserClaims(true), Authenticate()),
);

export const CurrentUser = createUserDecorator('CurrentUser', () => LibraryCurrentUser(), Authenticate());
