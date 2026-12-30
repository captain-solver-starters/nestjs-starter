import {
  Body,
  Controller,
  HttpCode,
  Inject,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import type { TokenPair } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  type LoginTransport,
  TOKEN_TRANSPORT,
} from '@/features/auth/core/auth-core';
import { UseThrottle } from '@/shared/throttler';
import {
  authPasswordLoginOptions,
  authPasswordThrottlerSignInByAccount,
  authPasswordThrottlerSignInByIp,
} from './auth-password.config.js';
import { AuthPasswordService } from './auth-password.service.js';
import { signInSchema, type SignInDto } from './dto/sign-in.dto.js';

@Controller('auth')
@UseGuards(ThrottlerGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthPasswordTokenController {
  constructor(
    private readonly authPasswordService: AuthPasswordService,
    @Inject(TOKEN_TRANSPORT)
    private readonly tokenTransport: LoginTransport<'token'>,
  ) {}

  @UseThrottle([
    authPasswordThrottlerSignInByIp,
    authPasswordThrottlerSignInByAccount,
  ])
  @Post('token')
  @HttpCode(200)
  async issueTokens(
    @Body({ schema: signInSchema }) signInDto: SignInDto,
  ): Promise<TokenPair> {
    const user = await this.authPasswordService.verifyCredentials(signInDto);
    return this.tokenTransport.signIn(user.id, authPasswordLoginOptions);
  }
}
