import { createHash } from 'node:crypto';
import { Inject, Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationProvider,
  AuthenticationRegistry,
  JwtError,
  JwtSigner,
  JwtVerifier,
  type AuthenticationResult,
} from '@nestjs/authentication';
import { HttpAdapterHost, Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { ConfigType } from '@/shared/config';
import {
  AcceptTokenUser,
  tokenUserSchema,
  type TokenUser,
} from '@/features/auth/core/auth-core';
import { authSessionConfig } from '../auth-session.config.js';
import { SessionCookieFullProvider } from './session-cookie-full.provider.js';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

const readCookie = (request: Request, name: string): string | undefined =>
  request.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.replace(/^[ \t]+|[ \t]+$/g, ''))
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);

const hash = (value: string): string =>
  createHash('sha256').update(value).digest('base64url');

const isSameOrigin = ({ method, headers }: Request): boolean =>
  safeMethods.has(method) || headers['sec-fetch-site'] === 'same-origin';

@Injectable()
export class SessionCookieTokenProvider extends AuthenticationProvider<
  TokenUser,
  unknown
> {
  private readonly signer: JwtSigner;
  private readonly verifier: JwtVerifier;

  constructor(
    @Inject(authSessionConfig.KEY)
    private readonly config: ConfigType<typeof authSessionConfig>,
    private readonly fullProvider: SessionCookieFullProvider,
    private readonly reflector: Reflector,
    private readonly adapterHost: HttpAdapterHost,
    registry: AuthenticationRegistry,
  ) {
    super();
    const { key, type } = config.token;
    this.signer = new JwtSigner({ key, type });
    this.verifier = new JwtVerifier({ key, type });
    registry.registerProvider(this, { order: 2 });
  }

  async authenticate(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<TokenUser, unknown> | null> {
    if (!this.reflector.get(AcceptTokenUser, context.getHandler())) {
      return null;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const sessionCookie = readCookie(request, this.config.session.cookieName);
    if (!sessionCookie) {
      return null;
    }
    const sessionHash = hash(sessionCookie);
    const tokenUser = isSameOrigin(request)
      ? await this.readToken(request, sessionHash)
      : undefined;
    if (tokenUser) {
      return { user: tokenUser };
    }

    const result = await this.fullProvider.authenticateSession(context);
    if (!result) {
      return null;
    }
    const user = { id: result.user.id, roles: result.user.roles };
    if (!result.mfa && result.session) {
      this.setToken(context, user, sessionHash, result.session.expiresAt);
    }
    return { ...result, user };
  }

  private async readToken(
    request: Request,
    sessionHash: string,
  ): Promise<TokenUser | undefined> {
    const token = readCookie(request, this.config.token.cookieName);
    if (!token) {
      return undefined;
    }
    try {
      const { sub, sid, roles } = await this.verifier.verify(token);
      return sid === sessionHash
        ? tokenUserSchema.safeParse({ id: sub, roles }).data
        : undefined;
    } catch (error) {
      if (error instanceof JwtError) {
        return undefined;
      }
      throw error;
    }
  }

  private setToken(
    context: ExecutionContext,
    { id, roles }: TokenUser,
    sessionHash: string,
    sessionExpiresAt: Date,
  ): void {
    const { cookieName, ttlSeconds } = this.config.token;
    const maxAge = Math.min(
      ttlSeconds,
      Math.floor((sessionExpiresAt.getTime() - Date.now()) / 1000),
    );
    if (maxAge <= 0) {
      return;
    }
    const token = this.signer.sign(
      { sub: id, sid: sessionHash, roles },
      { ttl: maxAge * 1000 },
    );
    this.adapterHost.httpAdapter.appendHeader(
      context.switchToHttp().getResponse(),
      'Set-Cookie',
      `${cookieName}=${token}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Lax`,
    );
  }
}
