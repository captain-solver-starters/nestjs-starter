import { Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService, type TokenPair } from '@nestjs/authentication';
import {
  AuthCoreService,
  type LoginOptions,
  type LoginTransport,
  type TokenUser,
} from '@/features/auth/core/auth-core';
import { UsersService } from '@/features/users';

@Injectable()
export class AuthJwtService implements LoginTransport<'token'> {
  readonly type = 'token';

  constructor(
    private readonly tokenService: TokenService,
    private readonly usersService: UsersService,
    authCoreService: AuthCoreService,
  ) {
    authCoreService.registerTransport(this);
  }

  async signIn(
    userId: string,
    { method, amr }: LoginOptions,
  ): Promise<TokenPair> {
    return this.tokenService.issue(userId, {
      method,
      claims: { ...(amr && { amr }), ...(await this.getUserClaims(userId)) },
    });
  }

  revokeAll(userId: string): Promise<void> {
    return this.tokenService.revokeAll(userId);
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokenService.refresh(refreshToken, {
      claims: async (current, userId) => ({
        ...current,
        ...(await this.getUserClaims(userId)),
      }),
    });
  }

  private async getUserClaims(
    userId: string,
  ): Promise<Pick<TokenUser, 'roles'>> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return { roles: user.roles };
  }
}
