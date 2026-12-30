import {
  Body,
  Controller,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { User } from '@/features/users';
import { UseThrottle } from '@/shared/throttler';
import { authPasswordThrottlerSignUp } from './auth-password.config.js';
import { AuthPasswordService } from './auth-password.service.js';
import { signUpSchema, type SignUpDto } from './dto/sign-up.dto.js';

@Controller('auth')
@UseGuards(ThrottlerGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthPasswordController {
  constructor(private readonly authPasswordService: AuthPasswordService) {}

  @UseThrottle([authPasswordThrottlerSignUp])
  @Post('sign-up')
  signUp(@Body({ schema: signUpSchema }) signUpDto: SignUpDto): Promise<User> {
    return this.authPasswordService.signUp(signUpDto);
  }
}
