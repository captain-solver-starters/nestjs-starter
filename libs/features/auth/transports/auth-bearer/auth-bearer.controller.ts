import { Body, Controller, HttpCode, Post, StandardSchemaValidationPipe, UseGuards, UsePipes } from '@nestjs/common';
import { AuthenticationGuard, Public, TokenService, type TokenPair } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthBearerService } from './auth-bearer.service.js';
import { refreshTokenSchema, type RefreshTokenDto } from './dto/refresh-token.dto.js';

@Controller('auth/token')
@UseGuards(ThrottlerGuard, AuthenticationGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthBearerController {
  constructor(
    private readonly tokenService: TokenService,
    private readonly authBearerService: AuthBearerService,
  ) {}

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenDto): Promise<TokenPair> {
    return this.authBearerService.refresh(refreshToken);
  }

  @Public()
  @Post('revoke')
  @HttpCode(204)
  async revoke(@Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenDto): Promise<void> {
    await this.tokenService.revoke(refreshToken);
  }
}
