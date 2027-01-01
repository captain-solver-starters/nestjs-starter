import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type HandoffRecord, type HandoffStore } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, inArray, lte } from 'drizzle-orm';
import type { AuthHandoffDatabase } from '../auth-handoff.relations.js';
import { authHandoffs } from '../entities/auth-handoff.entity.js';

@Injectable()
export class AuthHandoffStore implements HandoffStore {
  constructor(
    @InjectDrizzle() private readonly db: AuthHandoffDatabase,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ handoffs: this });
  }

  async saveHandoff(record: HandoffRecord): Promise<void> {
    await this.db.insert(authHandoffs).values({
      id: record.id,
      userId: record.userId,
      codeChallenge: record.codeChallenge,
      method: record.method,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    });
    const expired = this.db
      .select({ id: authHandoffs.id })
      .from(authHandoffs)
      .where(lte(authHandoffs.expiresAt, record.createdAt))
      .for('update', { skipLocked: true });
    await this.db.delete(authHandoffs).where(inArray(authHandoffs.id, expired));
  }

  async getHandoff(id: string): Promise<HandoffRecord | undefined> {
    const [row] = await this.db.select().from(authHandoffs).where(eq(authHandoffs.id, id));
    return row && this.toRecord(row);
  }

  async consumeHandoff(id: string): Promise<HandoffRecord | undefined> {
    const [row] = await this.db.delete(authHandoffs).where(eq(authHandoffs.id, id)).returning();
    return row && this.toRecord(row);
  }

  private toRecord({ method, ...row }: typeof authHandoffs.$inferSelect): HandoffRecord {
    return { ...row, ...(method && { method }) };
  }
}
