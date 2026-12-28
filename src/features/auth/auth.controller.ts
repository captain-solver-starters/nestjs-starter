import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticationGuard,
  CurrentUser,
  Public,
  SignInService,
  TokenService,
  type TokenPair,
} from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { UserWithRoles } from '@/features/users';
import {
  refreshTokenSchema,
  type RefreshTokenDto,
} from './dto/refresh-token.dto.js';

@Controller('auth')
@UseGuards(AuthenticationGuard, ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly signInService: SignInService,
    private readonly tokenService: TokenService,
  ) {}

  @Get('me')
  me(@CurrentUser() user: UserWithRoles): UserWithRoles {
    return user;
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }

  @Post('sign-out-everywhere')
  @HttpCode(204)
  async signOutEverywhere(@CurrentUser() user: UserWithRoles): Promise<void> {
    await this.signInService.signOutEverywhere(user.id);
  }

  @Public()
  @Post('token/refresh')
  @HttpCode(200)
  refreshTokens(
    @Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenDto,
  ): Promise<TokenPair> {
    return this.tokenService.refresh(refreshToken);
  }

  @Public()
  @Post('token/revoke')
  @HttpCode(204)
  async revokeTokens(
    @Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenDto,
  ): Promise<void> {
    await this.tokenService.revoke(refreshToken);
  }
}
