import { defineConfig } from 'drizzle-kit';
import { drizzlePostgresEnvSchema } from './src/shared/drizzle-postgres/drizzle-postgres.config.js';

const env = drizzlePostgresEnvSchema.parse(process.env);

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/features/**/entities/*.entity.ts',
  out: './drizzle',
  dbCredentials: {
    host: env.POSTGRES_HOST,
    port: env.POSTGRES_PORT,
    user: env.POSTGRES_USER,
    password: env.POSTGRES_PASSWORD,
    database: env.POSTGRES_DB,
    ssl: false,
  },
});
