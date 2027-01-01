import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationRegistry,
  type AuthenticationResult,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Reflector } from '@nestjs/core';
import { AcceptUserClaims, userClaimsSchema, type UserClaims } from '@/features/auth/core/auth-core';

@Injectable()
export class BearerUserClaimsProvider extends JwtBearerProvider<UserClaims> {
  constructor(
    private readonly reflector: Reflector,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 3 });
  }

  override async authenticate(context: ExecutionContext): Promise<AuthenticationResult<UserClaims, JwtClaims> | null> {
    return this.reflector.get(AcceptUserClaims, context.getHandler()) ? super.authenticate(context) : null;
  }

  protected validate({ sub, roles }: JwtClaims): UserClaims | undefined {
    return userClaimsSchema.safeParse({ id: sub, roles }).data;
  }
}
