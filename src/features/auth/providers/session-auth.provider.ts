import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { type UserWithRoles, UsersService } from '@/features/users';

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<UserWithRoles> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate(
    session: SessionRecord,
  ): Promise<UserWithRoles | undefined> {
    return this.usersService.findById(session.userId);
  }
}
