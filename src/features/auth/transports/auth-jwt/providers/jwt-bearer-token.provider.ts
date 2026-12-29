import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationRegistry,
  type AuthenticationResult,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Reflector } from '@nestjs/core';
import {
  AcceptTokenUser,
  tokenUserSchema,
  type TokenUser,
} from '@/features/auth/core/auth-core';

@Injectable()
export class JwtBearerTokenProvider extends JwtBearerProvider<TokenUser> {
  constructor(
    private readonly reflector: Reflector,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 3 });
  }

  override async authenticate(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<TokenUser, JwtClaims> | null> {
    return this.reflector.get(AcceptTokenUser, context.getHandler())
      ? super.authenticate(context)
      : null;
  }

  protected validate({ sub, roles }: JwtClaims): TokenUser | undefined {
    return tokenUserSchema.safeParse({ id: sub, roles }).data;
  }
}
