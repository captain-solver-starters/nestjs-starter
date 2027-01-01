import { Injectable, type OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { HandoffService, type TokenPair } from '@nestjs/authentication';
import { AuthCoreService, type BearerLoginTransport } from '@/features/auth/core/auth-core';

@Injectable()
export class AuthHandoffService implements OnModuleInit {
  private bearerTransport: BearerLoginTransport;

  constructor(
    private readonly handoffService: HandoffService,
    private readonly authCoreService: AuthCoreService,
  ) {}

  onModuleInit(): void {
    this.bearerTransport = this.authCoreService.getTransport('bearer');
  }

  async exchange(code: string, codeVerifier: string): Promise<TokenPair> {
    const tokensWithoutRoles = await this.handoffService.exchange(code, codeVerifier);
    if (!tokensWithoutRoles) {
      throw new UnauthorizedException('Invalid or expired code');
    }
    return this.bearerTransport.refresh(tokensWithoutRoles.refreshToken);
  }
}
