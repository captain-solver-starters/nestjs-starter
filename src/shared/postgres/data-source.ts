import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { ConfigModule } from '@/shared/config/config.module.js';
import { ConfigService } from '@/shared/config/config.service.js';

const context = await NestFactory.createApplicationContext(ConfigModule, {
  logger: ['error', 'fatal'],
});
const options = context.get(ConfigService).getPostgresConfig();
await context.close();

export default new DataSource({
  ...options,
  entities: [join(import.meta.dirname, '../../**/*.entity.js')],
  migrations: [join(import.meta.dirname, '../../**/migrations/*.js')],
});
