import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type RefreshTokenRecord, type RefreshTokenStore } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, isNotNull, isNull, lte, type SQL } from 'drizzle-orm';
import { bearerRefreshTokens } from '../entities/bearer-refresh-token.entity.js';
import type { AuthBearerDatabase } from '../auth-bearer.relations.js';

@Injectable()
export class BearerRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @InjectDrizzle() private readonly db: AuthBearerDatabase,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [row] = await this.db.select().from(bearerRefreshTokens).where(eq(bearerRefreshTokens.id, id));
    return row && this.toRecord(row);
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.db.insert(bearerRefreshTokens).values({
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
      .delete(bearerRefreshTokens)
      .where(
        inArray(bearerRefreshTokens.id, this.lockedIds(lte(bearerRefreshTokens.familyExpiresAt, record.createdAt))),
      );
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const updated = await this.db
      .update(bearerRefreshTokens)
      .set({ usedAt: at })
      .where(and(eq(bearerRefreshTokens.id, id), isNull(bearerRefreshTokens.usedAt)))
      .returning({ id: bearerRefreshTokens.id });
    return updated.length === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revoke(eq(bearerRefreshTokens.familyId, familyId));
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: bearerRefreshTokens.id })
      .from(bearerRefreshTokens)
      .where(and(eq(bearerRefreshTokens.familyId, familyId), isNotNull(bearerRefreshTokens.revokedAt)))
      .limit(1);
    return rows.length > 0;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.revoke(eq(bearerRefreshTokens.userId, userId));
  }

  private async revoke(condition: SQL): Promise<void> {
    await this.db
      .update(bearerRefreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(inArray(bearerRefreshTokens.id, this.lockedIds(condition)), isNull(bearerRefreshTokens.revokedAt)));
  }

  private lockedIds(condition: SQL) {
    return this.db
      .select({ id: bearerRefreshTokens.id })
      .from(bearerRefreshTokens)
      .where(condition)
      .orderBy(asc(bearerRefreshTokens.id))
      .for('update');
  }

  private toRecord({
    userId,
    usedAt,
    claims,
    revokedAt: _revokedAt,
    ...row
  }: typeof bearerRefreshTokens.$inferSelect): RefreshTokenRecord {
    return {
      ...row,
      userId: userId,
      ...(usedAt && { usedAt }),
      ...(claims && { claims }),
    };
  }
}
