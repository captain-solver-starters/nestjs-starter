import { Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AuthenticationGuard } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { UserWithRoles } from '@/features/users';
import { CurrentFullUser } from './auth-core.decorators.js';
import { AuthCoreService } from './auth-core.service.js';

@Controller('auth')
@UseGuards(ThrottlerGuard, AuthenticationGuard)
export class AuthCoreController {
  constructor(private readonly authCoreService: AuthCoreService) {}

  @Get('me')
  me(@CurrentFullUser() user: UserWithRoles): UserWithRoles {
    return user;
  }

  @Post('sign-out-everywhere')
  @HttpCode(204)
  async signOutEverywhere(
    @CurrentFullUser() user: UserWithRoles,
  ): Promise<void> {
    await this.authCoreService.signOutEverywhere(user.id);
  }
}
