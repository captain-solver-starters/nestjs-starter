import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationRegistry,
  type AuthenticationResult,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Reflector } from '@nestjs/core';
import { AcceptTokenUser } from '@/features/auth/core/auth-core';
import { type UserWithRoles, UsersService } from '@/features/users';

@Injectable()
export class SessionCookieFullProvider extends SessionCookieProvider<UserWithRoles> {
  constructor(
    private readonly usersService: UsersService,
    private readonly reflector: Reflector,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  override async authenticate(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<UserWithRoles, SessionRecord> | null> {
    return this.reflector.get(AcceptTokenUser, context.getHandler())
      ? null
      : this.authenticateSession(context);
  }

  authenticateSession(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<UserWithRoles, SessionRecord> | null> {
    return super.authenticate(context);
  }

  protected validate(
    session: SessionRecord,
  ): Promise<UserWithRoles | undefined> {
    return this.usersService.findById(session.userId);
  }
}
