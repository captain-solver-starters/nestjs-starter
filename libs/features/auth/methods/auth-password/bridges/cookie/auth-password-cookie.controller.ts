import { Body, Controller, HttpCode, Post, StandardSchemaValidationPipe, UseGuards, UsePipes } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthCookieService } from '@/features/auth/transports/auth-cookie';
import type { User } from '@/features/users';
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
export class AuthPasswordCookieController {
  constructor(
    private readonly authPasswordService: AuthPasswordService,
    private readonly authCookieService: AuthCookieService,
  ) {}

  @UseThrottle([authPasswordThrottlerSignInByIp, authPasswordThrottlerSignInByAccount])
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body({ schema: signInSchema }) signInDto: SignInDto): Promise<User> {
    const user = await this.authPasswordService.verifyCredentials(signInDto);
    await this.authCookieService.signIn(user.id, authPasswordLoginOptions);
    return user;
  }
}
