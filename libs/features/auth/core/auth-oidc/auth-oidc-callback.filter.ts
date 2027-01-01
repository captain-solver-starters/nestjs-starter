import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Inject, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Request, Response } from 'express';
import type { ConfigType } from '@/shared/config';
import { authOidcConfig } from './auth-oidc.config.js';
import { getOidcErrorCode } from './auth-oidc.errors.js';

@Catch(HttpException)
export class AuthOidcCallbackFilter implements ExceptionFilter<HttpException> {
  private readonly logger = new Logger(AuthOidcCallbackFilter.name);

  constructor(
    @Inject(authOidcConfig.KEY)
    private readonly config: ConfigType<typeof authOidcConfig>,
    private readonly adapterHost: HttpAdapterHost,
  ) {}

  catch(exception: HttpException, host: ArgumentsHost): void {
    const request = host.switchToHttp().getRequest<Request>();
    const error = getOidcErrorCode(exception, request.query.error);
    if (error !== 'access_denied') {
      this.logger.warn(`Sign-in failed: ${exception.message}`, { provider: request.params.provider, error });
    }
    const { redirectAfterError } = this.config;
    const separator = redirectAfterError.includes('?') ? '&' : '?';
    this.adapterHost.httpAdapter.redirect(
      host.switchToHttp().getResponse<Response>(),
      302,
      `${redirectAfterError}${separator}error=${error}`,
    );
  }
}
