import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore as RefreshTokenStoreContract,
} from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lte,
  type SQL,
} from 'drizzle-orm';
import { refreshTokens } from '../entities/refresh-token.entity.js';
import type { AuthJwtDatabase } from '../auth-jwt.relations.js';

@Injectable()
export class RefreshTokenStore implements RefreshTokenStoreContract {
  constructor(
    @InjectDrizzle() private readonly db: AuthJwtDatabase,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id));
    return row && this.toRecord(row);
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.db.insert(refreshTokens).values({
      id: record.id,
      familyId: record.familyId,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      familyExpiresAt: record.familyExpiresAt,
      usedAt: record.usedAt,
      claims: record.claims,
    });
    await this.db
      .delete(refreshTokens)
      .where(
        inArray(
          refreshTokens.id,
          this.lockedIds(lte(refreshTokens.familyExpiresAt, record.createdAt)),
        ),
      );
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const updated = await this.db
      .update(refreshTokens)
      .set({ usedAt: at })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.usedAt)))
      .returning({ id: refreshTokens.id });
    return updated.length === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revoke(eq(refreshTokens.familyId, familyId));
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: refreshTokens.id })
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.familyId, familyId),
          isNotNull(refreshTokens.revokedAt),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.revoke(eq(refreshTokens.userId, userId));
  }

  private async revoke(condition: SQL): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          inArray(refreshTokens.id, this.lockedIds(condition)),
          isNull(refreshTokens.revokedAt),
        ),
      );
  }

  private lockedIds(condition: SQL) {
    return this.db
      .select({ id: refreshTokens.id })
      .from(refreshTokens)
      .where(condition)
      .orderBy(asc(refreshTokens.id))
      .for('update');
  }

  private toRecord({
    userId,
    usedAt,
    claims,
    revokedAt: _revokedAt,
    ...row
  }: typeof refreshTokens.$inferSelect): RefreshTokenRecord {
    return {
      ...row,
      userId: userId,
      ...(usedAt && { usedAt }),
      ...(claims && { claims }),
    };
  }
}
