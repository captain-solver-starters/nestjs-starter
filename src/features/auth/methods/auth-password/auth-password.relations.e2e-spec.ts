import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import {
  authPasswordRelations,
  type AuthPasswordDatabase,
} from './auth-password.relations.js';

describe('Auth password relations (e2e)', () => {
  let moduleFixture: TestingModule;
  let db: AuthPasswordDatabase;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [DrizzlePostgresModule.forFeature(authPasswordRelations)],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthPasswordDatabase>(getDrizzleToken(), {
      strict: false,
    });
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('loads nested data through the features it depends on', async () => {
    const nested = { user: { with: { roles: true } } } as const;

    await expect(
      db.query.emailPasswordCredentials.findMany({ limit: 1, with: nested }),
    ).resolves.toBeInstanceOf(Array);
  });
});
