import { Test, TestingModule } from '@nestjs/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { Database } from '@/db/database.js';
import { DrizzlePostgresModule } from './drizzle-postgres.module.js';

describe('DrizzlePostgresModule (e2e)', () => {
  let moduleFixture: TestingModule;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [DrizzlePostgresModule],
    }).compile();
    await moduleFixture.init();
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('connects to postgres', async () => {
    const db = moduleFixture.get<Database>(getDrizzleToken(), {
      strict: false,
    });
    const { rows } = await db.execute<{ value: number }>(
      sql`SELECT 1 AS value`,
    );

    expect(rows).toEqual([{ value: 1 }]);
  });
});
