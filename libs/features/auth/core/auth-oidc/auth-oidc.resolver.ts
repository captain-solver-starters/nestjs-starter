import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  OidcAccountResolver,
  type OAuthTokens,
  type OidcProfile,
  type OidcResolveContext,
} from '@nestjs/authentication';
import { ModulesContainer } from '@nestjs/core';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { personNameFields, UsersService } from '@/features/users';
import { AuthOidcFlow, HandoffReadyError } from './auth-oidc.flow.js';
import { collectIdentityProviders } from './auth-oidc.identity-providers.js';
import type { AuthOidcDatabase, AuthOidcDatabaseExecutor } from './auth-oidc.relations.js';
import type { OidcIdentityProviderDefinition } from './auth-oidc.types.js';
import { oidcAccounts } from './entities/oidc-account.entity.js';

const personNameSchema = z.object({
  firstName: personNameFields.firstName.optional().catch(undefined),
  lastName: personNameFields.lastName.optional().catch(undefined),
});

const providerUserIdSchema = z
  .union([z.string().min(1), z.int()])
  .transform(String)
  .optional()
  .catch(undefined);

const getVerifiedEmail = ({ email, emailVerified }: OidcProfile): string | null => (emailVerified && email) || null;

@Injectable()
export class AuthOidcResolver extends OidcAccountResolver {
  private readonly identityProviders: Map<string, OidcIdentityProviderDefinition>;

  constructor(
    @InjectDrizzle() private readonly db: AuthOidcDatabase,
    private readonly usersService: UsersService,
    private readonly flow: AuthOidcFlow,
    modules: ModulesContainer,
    registry: AuthenticationRegistry,
  ) {
    super();
    this.identityProviders = collectIdentityProviders(modules);
    registry.registerHandler('oidc', this);
  }

  async resolveUser(
    profile: OidcProfile,
    _tokens: OAuthTokens,
    { linkTo }: OidcResolveContext,
  ): Promise<{ id: string } | null> {
    if (linkTo) {
      const ownerId = await this.saveAccount(profile, linkTo.id);
      return ownerId === linkTo.id ? { id: ownerId } : null;
    }
    const id = (await this.refreshAccount(profile)) ?? (await this.createUser(profile));
    if (this.flow.handoff) {
      throw new HandoffReadyError(id);
    }
    return { id };
  }

  private async refreshAccount(profile: OidcProfile): Promise<string | undefined> {
    const [account] = await this.db
      .update(oidcAccounts)
      .set(this.getAccountDetails(profile))
      .where(and(eq(oidcAccounts.provider, profile.provider), eq(oidcAccounts.subject, profile.subject)))
      .returning({ userId: oidcAccounts.userId });
    return account?.userId;
  }

  private createUser(profile: OidcProfile): Promise<string> {
    const personName = personNameSchema.parse(
      this.identityProviders.get(profile.provider)?.toPersonName(profile) ?? {},
    );

    return this.db.transaction(async (tx) => {
      const user = await this.usersService.create(personName, tx);
      const ownerId = await this.saveAccount(profile, user.id, tx);
      if (ownerId !== user.id) {
        await this.usersService.delete(user.id, tx);
      }
      return ownerId;
    });
  }

  private async saveAccount(
    profile: OidcProfile,
    userId: string,
    executor: AuthOidcDatabaseExecutor = this.db,
  ): Promise<string> {
    const details = this.getAccountDetails(profile);
    const [account] = await executor
      .insert(oidcAccounts)
      .values({ provider: profile.provider, subject: profile.subject, userId, ...details })
      .onConflictDoUpdate({ target: [oidcAccounts.provider, oidcAccounts.subject], set: details })
      .returning({ userId: oidcAccounts.userId });
    return account.userId;
  }

  private getAccountDetails(profile: OidcProfile): { email: string | null; providerUserId?: string } {
    const identityProvider = this.identityProviders.get(profile.provider);
    return {
      email: getVerifiedEmail(profile),
      providerUserId: providerUserIdSchema.parse(identityProvider?.toProviderUserId?.(profile)),
    };
  }
}
