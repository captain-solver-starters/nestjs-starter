import { type DynamicModule, Module } from '@nestjs/common';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import type { AnyRelations } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import {
  ConfigModule,
  type ConfigType,
} from '@/shared/config/config.module.js';
import { drizzlePostgresConfig } from './drizzle-postgres.config.js';

const connectionToken = getDrizzleToken('postgres');

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      name: 'postgres',
      imports: [ConfigModule.forFeature(drizzlePostgresConfig)],
      inject: [drizzlePostgresConfig.KEY],
      useFactory: (connection: ConfigType<typeof drizzlePostgresConfig>) => ({
        drizzle,
        connection,
      }),
    }),
  ],
})
export class DrizzlePostgresModule {
  static forFeature(relations: AnyRelations): DynamicModule {
    return {
      module: DrizzlePostgresModule,
      providers: [
        {
          provide: getDrizzleToken(),
          inject: [connectionToken],
          useFactory: ({ $client }: NodePgDatabase & { $client: Pool }) =>
            drizzle({ client: $client, relations }),
        },
      ],
      exports: [getDrizzleToken()],
    };
  }
}
