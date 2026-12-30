import {
  Body,
  Controller,
  HttpCode,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import {
  AuthenticationGuard,
  Public,
  TokenService,
  type TokenPair,
} from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthJwtService } from './auth-jwt.service.js';
import {
  refreshTokenSchema,
  type RefreshTokenDto,
} from './dto/refresh-token.dto.js';

@Controller('auth/token')
@UseGuards(ThrottlerGuard, AuthenticationGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthJwtController {
  constructor(
    private readonly tokenService: TokenService,
    private readonly authJwtService: AuthJwtService,
  ) {}

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(
    @Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenDto,
  ): Promise<TokenPair> {
    return this.authJwtService.refresh(refreshToken);
  }

  @Public()
  @Post('revoke')
  @HttpCode(204)
  async revoke(
    @Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenDto,
  ): Promise<void> {
    await this.tokenService.revoke(refreshToken);
  }
}
