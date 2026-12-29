import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  AuthenticationGuard,
  Public,
  SignInService,
} from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller('auth')
@UseGuards(ThrottlerGuard, AuthenticationGuard)
export class AuthSessionController {
  constructor(private readonly signInService: SignInService) {}

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }
}
