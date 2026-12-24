import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { PostgresModule } from './postgres.module.js';

describe('PostgresModule (e2e)', () => {
  let moduleFixture: TestingModule;

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [PostgresModule],
    }).compile();
    await moduleFixture.init();
  });

  afterAll(async () => {
    await moduleFixture?.close();
  });

  it('connects to postgres', async () => {
    const dataSource = moduleFixture.get(DataSource, { strict: false });

    expect(await dataSource.query('SELECT 1 AS value')).toEqual([{ value: 1 }]);
  });
});
