import { randomUUID } from 'node:crypto';
import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq, like, sql } from 'drizzle-orm';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { AuthOidcFlow, type OidcFlowContext } from '../auth-oidc.flow.js';
import { authOidcRelations, type AuthOidcDatabase } from '../auth-oidc.relations.js';
import { oidcStates } from '../entities/oidc-state.entity.js';
import { AuthOidcStateStore, MAX_PENDING_LOGINS } from './auth-oidc-state.store.js';

describe('Auth OIDC state store (e2e)', () => {
  let moduleFixture: TestingModule;
  let db: AuthOidcDatabase;

  const flow = new AuthOidcFlow();
  const createStore = (database: AuthOidcDatabase) =>
    new AuthOidcStateStore(database, flow, new AuthenticationStorage());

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

  const cases = authenticationStoreContract(() => ({ oidcStates: createStore(db) }), {
    contracts: ['oidcStates'],
    concurrent: true,
  });

  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }

  it('keeps the request of an application next to the login', async () => {
    const store = createStore(db);
    const state = randomUUID();
    const handoff = { redirectUri: 'com.example.app:/callback', codeChallenge: 'challenge' };
    const transaction = {
      state,
      provider: 'test',
      codeVerifier: 'verifier',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    };
    await flow.run({ handoff }, () => store.saveOidcState(transaction));

    const context: OidcFlowContext = {};
    await expect(flow.run(context, () => store.consumeOidcState(state))).resolves.toEqual(transaction);
    expect(context).toEqual({ handoff });
  });

  it('drops the logins that expire first past the cap', async () => {
    const prefix = randomUUID();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
    const rollback = new Error('rollback');

    const run = db.transaction(async (tx) => {
      await tx.execute(sql`
        insert into ${oidcStates} (state, provider, code_verifier, created_at, expires_at)
        select ${prefix} || n, 'test', 'verifier', ${createdAt.toISOString()}::timestamptz,
          ${expiresAt.toISOString()}::timestamptz + n * interval '1 second'
        from generate_series(1, ${sql.raw(String(MAX_PENDING_LOGINS))}) n
      `);
      await createStore(tx as unknown as AuthOidcDatabase).saveOidcState({
        state: `${prefix}last`,
        provider: 'test',
        codeVerifier: 'verifier',
        createdAt,
        expiresAt: new Date(expiresAt.getTime() + 365 * 24 * 60 * 60 * 1000),
      });

      await expect(tx.$count(oidcStates, like(oidcStates.state, `${prefix}%`))).resolves.toBe(MAX_PENDING_LOGINS);
      await expect(tx.$count(oidcStates, eq(oidcStates.state, `${prefix}1`))).resolves.toBe(0);
      throw rollback;
    });

    await expect(run).rejects.toBe(rollback);
  });
});
