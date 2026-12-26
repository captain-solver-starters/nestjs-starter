import { Module } from '@nestjs/common';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { relations } from '@/db/relations.js';
import {
  ConfigModule,
  type ConfigType,
} from '@/shared/config/config.module.js';
import { drizzlePostgresConfig } from './drizzle-postgres.config.js';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      name: 'postgres',
      imports: [ConfigModule.forFeature(drizzlePostgresConfig)],
      inject: [drizzlePostgresConfig.KEY],
      useFactory: (connection: ConfigType<typeof drizzlePostgresConfig>) => ({
        drizzle,
        connection,
        relations,
      }),
    }),
  ],
  providers: [
    { provide: getDrizzleToken(), useExisting: getDrizzleToken('postgres') },
  ],
  exports: [getDrizzleToken()],
})
export class DrizzlePostgresModule {}
