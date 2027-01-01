import {
  Controller,
  Get,
  Param,
  Query,
  Redirect,
  StandardSchemaValidationPipe,
  UseFilters,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthOidcCallbackFilter } from './auth-oidc-callback.filter.js';
import { AuthOidcService } from './auth-oidc.service.js';
import { oidcAppLoginSchema, type OidcAppLoginDto } from './dto/oidc-app-login.dto.js';
import { oidcLoginSchema, type OidcLoginDto } from './dto/oidc-login.dto.js';

@Controller('auth/oidc/:provider')
@UseGuards(ThrottlerGuard)
@UsePipes(StandardSchemaValidationPipe)
export class AuthOidcController {
  constructor(private readonly authOidcService: AuthOidcService) {}

  @Get('login')
  @Redirect()
  login(
    @Param('provider') provider: string,
    @Query({ schema: oidcLoginSchema }) { redirectTo, link }: OidcLoginDto,
  ): Promise<{ url: string }> {
    return this.authOidcService.startBrowserLogin(provider, { redirectTo, link: link === 'true' });
  }

  @Get('login/app')
  @Redirect()
  appLogin(
    @Param('provider') provider: string,
    @Query({ schema: oidcAppLoginSchema }) handoff: OidcAppLoginDto,
  ): Promise<{ url: string }> {
    return this.authOidcService.startAppLogin(provider, handoff);
  }

  @UseFilters(AuthOidcCallbackFilter)
  @Get('callback')
  @Redirect()
  callback(@Param('provider') provider: string, @Query() query: Record<string, unknown>): Promise<{ url: string }> {
    return this.authOidcService.finishLogin(provider, query);
  }
}
