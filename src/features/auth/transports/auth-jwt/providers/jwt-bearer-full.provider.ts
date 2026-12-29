import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationRegistry,
  type AuthenticationResult,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Reflector } from '@nestjs/core';
import { AcceptTokenUser } from '@/features/auth/core/auth-core';
import { type UserWithRoles, UsersService } from '@/features/users';

@Injectable()
export class JwtBearerFullProvider extends JwtBearerProvider<UserWithRoles> {
  constructor(
    private readonly usersService: UsersService,
    private readonly reflector: Reflector,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  override async authenticate(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<UserWithRoles, JwtClaims> | null> {
    return this.reflector.get(AcceptTokenUser, context.getHandler())
      ? null
      : super.authenticate(context);
  }

  protected async validate({
    sub,
  }: JwtClaims): Promise<UserWithRoles | undefined> {
    return sub ? this.usersService.findById(sub) : undefined;
  }
}
