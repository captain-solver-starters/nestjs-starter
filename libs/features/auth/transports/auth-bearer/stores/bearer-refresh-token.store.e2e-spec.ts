import { randomUUID } from 'node:crypto';
import { AuthenticationStorage, type RefreshTokenStore } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { users } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { finalRelations, type AuthBearerDatabase } from '../auth-bearer.relations.js';
import { BearerRefreshTokenStore } from './bearer-refresh-token.store.js';

describe('Bearer refresh token store (e2e)', () => {
  const lastName = `${randomUUID()}.auth-bearer-store.test`;
  const databaseIds = new Map<string, Promise<string>>();
  const contractIds = new Map<string, string>();
  let moduleFixture: TestingModule;
  let db: AuthBearerDatabase;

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

  const createRefreshTokens = (): RefreshTokenStore => {
    const store = new BearerRefreshTokenStore(db, new AuthenticationStorage());
    return {
      getRefreshToken: async (id) => {
        const record = await store.getRefreshToken(id);
        return record && toContractRecord(record);
      },
      saveRefreshToken: async (record) =>
        store.saveRefreshToken({
          ...record,
          userId: await toDatabaseId(record.userId),
        }),
      markRefreshTokenUsed: (id, at) => store.markRefreshTokenUsed(id, at),
      revokeRefreshTokenFamily: (id) => store.revokeRefreshTokenFamily(id),
      isRefreshTokenFamilyRevoked: (id) => store.isRefreshTokenFamilyRevoked(id),
      revokeUserRefreshTokens: async (userId) => store.revokeUserRefreshTokens(await toDatabaseId(userId)),
    };
  };

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [DrizzlePostgresModule.forFeature(finalRelations)],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthBearerDatabase>(getDrizzleToken(), {
      strict: false,
    });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await moduleFixture?.close();
  });

  const cases = authenticationStoreContract(() => ({ refreshTokens: createRefreshTokens() }), {
    contracts: ['refreshTokens'],
    concurrent: true,
  });

  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }
});
