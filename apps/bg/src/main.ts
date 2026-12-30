import { NestFactory } from '@nestjs/core';
import { BgModule } from './bg.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(BgModule);
  app.enableShutdownHooks();
}
await bootstrap();
