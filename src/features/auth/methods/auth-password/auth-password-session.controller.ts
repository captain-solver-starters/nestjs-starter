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
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  type LoginTransport,
  SESSION_TRANSPORT,
} from '@/features/auth/core/auth-core';
import type { User } from '@/features/users';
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
export class AuthPasswordSessionController {
  constructor(
    private readonly authPasswordService: AuthPasswordService,
    @Inject(SESSION_TRANSPORT)
    private readonly sessionTransport: LoginTransport<'session'>,
  ) {}

  @UseThrottle([
    authPasswordThrottlerSignInByIp,
    authPasswordThrottlerSignInByAccount,
  ])
  @Post('sign-in')
  @HttpCode(200)
  async signIn(
    @Body({ schema: signInSchema }) signInDto: SignInDto,
  ): Promise<User> {
    const user = await this.authPasswordService.verifyCredentials(signInDto);
    await this.sessionTransport.signIn(user.id, authPasswordLoginOptions);
    return user;
  }
}
