import {
  Controller,
  Get,
  Param,
  Query,
  Redirect,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { type OidcRedirect, OidcService } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { oidcLoginSchema, type OidcLoginDto } from './dto/oidc-login.dto.js';

@Controller('auth/oidc/:provider')
@UseGuards(ThrottlerGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthOidcController {
  constructor(private readonly oidcService: OidcService) {}

  @Get('login')
  @Redirect()
  login(
    @Param('provider') provider: string,
    @Query({ schema: oidcLoginSchema }) { redirectTo, link }: OidcLoginDto,
  ): Promise<OidcRedirect> {
    return this.oidcService.start(provider, { redirectTo, link: link === 'true' });
  }

  @Get('callback')
  @Redirect()
  callback(@Param('provider') provider: string, @Query() query: Record<string, unknown>): Promise<OidcRedirect> {
    return this.oidcService.finish(provider, query);
  }
}
