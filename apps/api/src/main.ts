import { ConsoleLogger, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ApiModule } from './api.module.js';

async function bootstrap() {
  const isProd = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(ApiModule, {
    logger: new ConsoleLogger({
      json: isProd,
      redact: ['password', 'authorization', 'cookie', 'token'],
    }),
    forceCloseConnections: !isProd,
  });
  app.enableCsrfProtection();
  app.enableShutdownHooks();

  const port = Number(process.env.PORT || 3000);
  await app.listen(port);

  new Logger('Bootstrap').log('Application is listening', { port });
}
await bootstrap();
