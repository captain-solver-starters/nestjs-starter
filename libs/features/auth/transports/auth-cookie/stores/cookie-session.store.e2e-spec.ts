import { randomUUID } from 'node:crypto';
import { AuthenticationStorage, type SessionStore } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { users } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { finalRelations, type AuthCookieDatabase } from '../auth-cookie.relations.js';
import { CookieSessionStore } from './cookie-session.store.js';

describe('Cookie session store (e2e)', () => {
  const lastName = `${randomUUID()}.auth-cookie-store.test`;
  const databaseIds = new Map<string, Promise<string>>();
  const contractIds = new Map<string, string>();
  let moduleFixture: TestingModule;
  let db: AuthCookieDatabase;

  const toDatabaseId = (contractId: string): Promise<string> => {
    let databaseId = databaseIds.get(contractId);
    if (!databaseId) {
      databaseId = db
        .insert(users)
        .values({ firstName: contractId, lastName })
        .returning({ id: users.id })
        .then(([user]) => {
          contractIds.set(user.id, contractId);
          return user.id;
        });
      databaseIds.set(contractId, databaseId);
    }
    return databaseId;
  };

  const toContractRecord = <T extends { userId: string }>(record: T): T => ({
    ...record,
    userId: contractIds.get(record.userId)!,
  });

  const createSessions = (): SessionStore => {
    const store = new CookieSessionStore(db, new AuthenticationStorage());
    return {
      getSession: async (id) => {
        const record = await store.getSession(id);
        return record && toContractRecord(record);
      },
      createSession: async (record) =>
        store.createSession({
          ...record,
          userId: await toDatabaseId(record.userId),
        }),
      touchSession: (id, at) => store.touchSession(id, at),
      deleteSession: (id) => store.deleteSession(id),
      listUserSessions: async (userId) =>
        (await store.listUserSessions(await toDatabaseId(userId))).map(toContractRecord),
      deleteUserSessions: async (userId) => store.deleteUserSessions(await toDatabaseId(userId)),
    };
  };

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [DrizzlePostgresModule.forFeature(finalRelations)],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthCookieDatabase>(getDrizzleToken(), {
      strict: false,
    });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await moduleFixture?.close();
  });

  const cases = authenticationStoreContract(() => ({ sessions: createSessions() }), {
    contracts: ['sessions'],
    concurrent: true,
  });

  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }
});
