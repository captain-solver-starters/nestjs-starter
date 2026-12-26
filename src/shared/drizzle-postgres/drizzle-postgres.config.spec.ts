import { drizzlePostgresConfig } from './drizzle-postgres.config.js';

describe('drizzlePostgresConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('POSTGRES_HOST', 'postgres-host');
    vi.stubEnv('POSTGRES_PORT', '5433');
    vi.stubEnv('POSTGRES_USER', 'user');
    vi.stubEnv('POSTGRES_PASSWORD', 'secret');
    vi.stubEnv('POSTGRES_DB', 'db');

    expect(drizzlePostgresConfig()).toEqual({
      host: 'postgres-host',
      port: 5433,
      user: 'user',
      password: 'secret',
      database: 'db',
    });
  });

  it('rejects invalid environment variables', () => {
    vi.stubEnv('POSTGRES_PORT', 'invalid');

    expect(() => drizzlePostgresConfig()).toThrow('POSTGRES_PORT');
  });
});
