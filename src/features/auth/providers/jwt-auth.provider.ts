import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { type UserWithRoles, UsersService } from '@/features/users';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<UserWithRoles> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  protected async validate({
    sub,
  }: JwtClaims): Promise<UserWithRoles | undefined> {
    return sub ? this.usersService.findById(sub) : undefined;
  }
}
