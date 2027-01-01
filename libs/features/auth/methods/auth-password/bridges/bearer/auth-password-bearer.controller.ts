import { Body, Controller, HttpCode, Post, StandardSchemaValidationPipe, UseGuards, UsePipes } from '@nestjs/common';
import type { TokenPair } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthBearerService } from '@/features/auth/transports/auth-bearer';
import { UseThrottle } from '@/shared/throttler';
import {
  authPasswordLoginOptions,
  authPasswordThrottlerSignInByAccount,
  authPasswordThrottlerSignInByIp,
} from '../../auth-password.config.js';
import { AuthPasswordService } from '../../auth-password.service.js';
import { signInSchema, type SignInDto } from '../../dto/sign-in.dto.js';

@Controller('auth')
@UseGuards(ThrottlerGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthPasswordBearerController {
  constructor(
    private readonly authPasswordService: AuthPasswordService,
    private readonly authBearerService: AuthBearerService,
  ) {}

  @UseThrottle([authPasswordThrottlerSignInByIp, authPasswordThrottlerSignInByAccount])
  @Post('token')
  @HttpCode(200)
  async issueTokens(@Body({ schema: signInSchema }) signInDto: SignInDto): Promise<TokenPair> {
    const user = await this.authPasswordService.verifyCredentials(signInDto);
    return this.authBearerService.signIn(user.id, authPasswordLoginOptions);
  }
}
