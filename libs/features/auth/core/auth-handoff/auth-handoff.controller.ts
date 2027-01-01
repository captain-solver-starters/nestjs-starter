import { Body, Controller, HttpCode, Post, StandardSchemaValidationPipe, UseGuards, UsePipes } from '@nestjs/common';
import type { TokenPair } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthHandoffService } from './auth-handoff.service.js';
import { exchangeHandoffSchema, type ExchangeHandoffDto } from './dto/exchange-handoff.dto.js';

@Controller('auth/token')
@UseGuards(ThrottlerGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthHandoffController {
  constructor(private readonly authHandoffService: AuthHandoffService) {}

  @Post('exchange')
  @HttpCode(200)
  exchange(@Body({ schema: exchangeHandoffSchema }) { code, codeVerifier }: ExchangeHandoffDto): Promise<TokenPair> {
    return this.authHandoffService.exchange(code, codeVerifier);
  }
}
