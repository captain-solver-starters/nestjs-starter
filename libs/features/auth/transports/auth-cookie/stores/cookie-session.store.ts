import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type SessionRecord, type SessionStore } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, lt, lte } from 'drizzle-orm';
import { cookieSessions } from '../entities/cookie-session.entity.js';
import type { AuthCookieDatabase } from '../auth-cookie.relations.js';

@Injectable()
export class CookieSessionStore implements SessionStore {
  constructor(
    @InjectDrizzle() private readonly db: AuthCookieDatabase,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [row] = await this.db.select().from(cookieSessions).where(eq(cookieSessions.id, id));
    return row && this.toRecord(row);
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.db.insert(cookieSessions).values({
      id: record.id,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      lastActiveAt: record.lastActiveAt,
      mfa: record.mfa,
      metadata: record.metadata,
    });
    await this.db.delete(cookieSessions).where(lte(cookieSessions.expiresAt, record.createdAt));
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.db
      .update(cookieSessions)
      .set({ lastActiveAt })
      .where(and(eq(cookieSessions.id, id), lt(cookieSessions.lastActiveAt, lastActiveAt)));
  }

  async deleteSession(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(cookieSessions)
      .where(eq(cookieSessions.id, id))
      .returning({ id: cookieSessions.id });
    return deleted.length > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.db.select().from(cookieSessions).where(eq(cookieSessions.userId, userId));
    return rows.map((row) => this.toRecord(row));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.db.delete(cookieSessions).where(eq(cookieSessions.userId, userId));
  }

  private toRecord({ userId, mfa, metadata, ...row }: typeof cookieSessions.$inferSelect): SessionRecord {
    return {
      ...row,
      userId: userId,
      ...(mfa && { mfa }),
      ...(metadata && { metadata }),
    };
  }
}
