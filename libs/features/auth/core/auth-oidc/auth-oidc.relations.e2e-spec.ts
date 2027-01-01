import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { authOidcRelations, type AuthOidcDatabase } from './auth-oidc.relations.js';

describe('Auth OIDC relations (e2e)', () => {
  let moduleFixture: TestingModule;
  let db: AuthOidcDatabase;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [DrizzlePostgresModule.forFeature(authOidcRelations)],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthOidcDatabase>(getDrizzleToken(), { strict: false });
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('loads nested data through the features it depends on', async () => {
    const nested = { user: { with: { roles: true } } } as const;

    await expect(db.query.oidcAccounts.findMany({ limit: 1, with: nested })).resolves.toBeInstanceOf(Array);
    await expect(db.query.oidcStates.findMany({ limit: 1 })).resolves.toBeInstanceOf(Array);
  });
});
