import { HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type HandoffRequest, HandoffService, OidcService } from '@nestjs/authentication';
import { ModulesContainer } from '@nestjs/core';
import type { LoginType } from '@/features/auth/core/auth-core';
import { collectOidcBridges } from './auth-oidc.bridges.js';
import { getOidcErrorCode } from './auth-oidc.errors.js';
import { AuthOidcFlow, HandoffReadyError, type OidcFlowContext } from './auth-oidc.flow.js';

interface BrowserRedirect {
  url: string;
}

@Injectable()
export class AuthOidcService {
  private readonly logger = new Logger(AuthOidcService.name);
  private readonly bridges: Map<string, Set<LoginType>>;

  constructor(
    private readonly oidcService: OidcService,
    private readonly handoffService: HandoffService,
    private readonly flow: AuthOidcFlow,
    modules: ModulesContainer,
  ) {
    this.bridges = collectOidcBridges(modules);
  }

  async startBrowserLogin(provider: string, options: { redirectTo?: string; link: boolean }): Promise<BrowserRedirect> {
    this.requireBridge(provider, 'cookie');
    return this.oidcService.start(provider, options);
  }

  async startAppLogin(provider: string, handoff: HandoffRequest): Promise<BrowserRedirect> {
    this.requireBridge(provider, 'bearer');
    this.handoffService.check(handoff);
    return this.flow.run({ handoff }, () => this.oidcService.start(provider));
  }

  async finishLogin(provider: string, query: Record<string, unknown>): Promise<BrowserRedirect> {
    const context: OidcFlowContext = {};
    try {
      return await this.flow.run(context, () => this.oidcService.finish(provider, query));
    } catch (error) {
      if (!context.handoff) {
        throw error;
      }
      return this.returnToApp(provider, query, context.handoff, error);
    }
  }

  private async returnToApp(
    provider: string,
    query: Record<string, unknown>,
    handoff: HandoffRequest,
    result: unknown,
  ): Promise<BrowserRedirect> {
    if (result instanceof HandoffReadyError) {
      const { redirectUri } = await this.handoffService.start(result.userId, handoff, { method: `oidc:${provider}` });
      return { url: redirectUri };
    }
    if (!(result instanceof HttpException)) {
      throw result;
    }
    const error = getOidcErrorCode(result, query.error);
    if (error !== 'access_denied') {
      this.logger.warn(`Sign-in failed: ${result.message}`, { provider, error });
    }
    const url = new URL(handoff.redirectUri);
    url.searchParams.set('error', error);
    if (handoff.state !== undefined) {
      url.searchParams.set('state', handoff.state);
    }
    return { url: url.toString() };
  }

  private requireBridge(provider: string, transport: LoginType): void {
    if (!this.bridges.get(provider)?.has(transport)) {
      throw new NotFoundException();
    }
  }
}
