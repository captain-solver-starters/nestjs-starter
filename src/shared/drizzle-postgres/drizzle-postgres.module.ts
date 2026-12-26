import { Module } from '@nestjs/common';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { relations } from '@/db/relations.js';
import { ConfigModule } from '@/shared/config/config.module.js';
import { ConfigService } from '@/shared/config/config.service.js';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      name: 'postgres',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        drizzle,
        connection: config.getPostgresConfig(),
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
