import { Injectable } from '@nestjs/common';
import { SignInService } from '@nestjs/authentication';
import {
  AuthCoreService,
  type LoginOptions,
  type LoginTransport,
} from '@/features/auth/core/auth-core';

@Injectable()
export class AuthSessionService implements LoginTransport<'session'> {
  readonly type = 'session';

  constructor(
    private readonly signInService: SignInService,
    authCoreService: AuthCoreService,
  ) {
    authCoreService.registerTransport(this);
  }

  async signIn(userId: string, { method }: LoginOptions): Promise<void> {
    await this.signInService.signIn(userId, { method });
  }

  revokeAll(userId: string): Promise<void> {
    return this.signInService.signOutEverywhere(userId);
  }
}
