import { Module } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getDrizzleToken, InjectDrizzle } from '@nestjs/drizzle';
import { defineRelationsPart, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { pgTable, uuid } from 'drizzle-orm/pg-core';
import type { Pool } from 'pg';
import { DrizzlePostgresModule } from './drizzle-postgres.module.js';

type TestDatabase = NodePgDatabase & { $client: Pool };

const cats = pgTable('cats', { id: uuid().primaryKey() });
const dogs = pgTable('dogs', { id: uuid().primaryKey() });

@Module({
  imports: [DrizzlePostgresModule.forFeature(defineRelationsPart({ cats }))],
})
class CatsModule {
  constructor(@InjectDrizzle() readonly db: TestDatabase) {}
}

@Module({
  imports: [DrizzlePostgresModule.forFeature(defineRelationsPart({ dogs }))],
})
class DogsModule {
  constructor(@InjectDrizzle() readonly db: TestDatabase) {}
}

describe('DrizzlePostgresModule (e2e)', () => {
  let moduleFixture: TestingModule;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [CatsModule, DogsModule],
    }).compile();
    await moduleFixture.init();
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('connects to postgres', async () => {
    const { rows } = await moduleFixture
      .get(CatsModule)
      .db.execute<{ value: number }>(sql`SELECT 1 AS value`);

    expect(rows).toEqual([{ value: 1 }]);
  });

  it('gives each feature its own relations over one shared pool', () => {
    const catsDb = moduleFixture.get(CatsModule).db;
    const dogsDb = moduleFixture.get(DogsModule).db;
    const connection = moduleFixture.get<TestDatabase>(
      getDrizzleToken('postgres'),
      { strict: false },
    );

    expect(Object.keys(catsDb.query)).toEqual(['cats']);
    expect(Object.keys(dogsDb.query)).toEqual(['dogs']);
    expect(catsDb.$client).toBe(connection.$client);
    expect(dogsDb.$client).toBe(connection.$client);
  });
});
