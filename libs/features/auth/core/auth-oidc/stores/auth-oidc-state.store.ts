import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type OidcStateStore, type OidcTransaction } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, eq, inArray, lte } from 'drizzle-orm';
import { AuthOidcFlow } from '../auth-oidc.flow.js';
import type { AuthOidcDatabase } from '../auth-oidc.relations.js';
import { oidcStates } from '../entities/oidc-state.entity.js';

export const MAX_PENDING_LOGINS = 10_000;

@Injectable()
export class AuthOidcStateStore implements OidcStateStore {
  constructor(
    @InjectDrizzle() private readonly db: AuthOidcDatabase,
    private readonly flow: AuthOidcFlow,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ oidcStates: this });
  }

  async saveOidcState(transaction: OidcTransaction): Promise<void> {
    await this.db.insert(oidcStates).values({
      state: transaction.state,
      provider: transaction.provider,
      nonce: transaction.nonce,
      codeVerifier: transaction.codeVerifier,
      redirectTo: transaction.redirectTo,
      link: transaction.link,
      handoff: this.flow.handoff,
      createdAt: transaction.createdAt,
      expiresAt: transaction.expiresAt,
    });
    const expired = this.db
      .select({ state: oidcStates.state })
      .from(oidcStates)
      .where(lte(oidcStates.expiresAt, transaction.createdAt))
      .for('update', { skipLocked: true });
    await this.db.delete(oidcStates).where(inArray(oidcStates.state, expired));
    const excess = this.db
      .select({ state: oidcStates.state })
      .from(oidcStates)
      .orderBy(desc(oidcStates.expiresAt))
      .offset(MAX_PENDING_LOGINS)
      .for('update', { skipLocked: true });
    await this.db.delete(oidcStates).where(inArray(oidcStates.state, excess));
  }

  async consumeOidcState(state: string): Promise<OidcTransaction | undefined> {
    const [row] = await this.db.delete(oidcStates).where(eq(oidcStates.state, state)).returning();
    if (!row) {
      return undefined;
    }
    const { handoff, ...transaction } = row;
    if (handoff) {
      this.flow.restoreHandoff(handoff);
    }
    return this.toTransaction(transaction);
  }

  private toTransaction({
    nonce,
    redirectTo,
    link,
    ...row
  }: Omit<typeof oidcStates.$inferSelect, 'handoff'>): OidcTransaction {
    return {
      ...row,
      ...(nonce && { nonce }),
      ...(redirectTo && { redirectTo }),
      ...(link && { link }),
    };
  }
}
