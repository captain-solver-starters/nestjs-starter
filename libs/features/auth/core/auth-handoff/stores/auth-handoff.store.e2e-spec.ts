import { randomUUID } from 'node:crypto';
import { AuthenticationStorage, type HandoffStore } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { users } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { authHandoffRelations, type AuthHandoffDatabase } from '../auth-handoff.relations.js';
import { AuthHandoffStore } from './auth-handoff.store.js';

describe('Auth handoff store (e2e)', () => {
  const lastName = `${randomUUID()}.auth-handoff-store.test`;
  const databaseIds = new Map<string, Promise<string>>();
  const contractIds = new Map<string, string>();
  let moduleFixture: TestingModule;
  let db: AuthHandoffDatabase;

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

  const createHandoffs = (): HandoffStore => {
    const store = new AuthHandoffStore(db, new AuthenticationStorage());
    return {
      saveHandoff: async (record) => store.saveHandoff({ ...record, userId: await toDatabaseId(record.userId) }),
      getHandoff: async (id) => {
        const record = await store.getHandoff(id);
        return record && toContractRecord(record);
      },
      consumeHandoff: async (id) => {
        const record = await store.consumeHandoff(id);
        return record && toContractRecord(record);
      },
    };
  };

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [DrizzlePostgresModule.forFeature(authHandoffRelations)],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthHandoffDatabase>(getDrizzleToken(), {
      strict: false,
    });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await moduleFixture?.close();
  });

  const cases = authenticationStoreContract(() => ({ handoffs: createHandoffs() }), {
    contracts: ['handoffs'],
    concurrent: true,
  });

  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }
});
