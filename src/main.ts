import { ConsoleLogger, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app/app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({
      json: process.env.NODE_ENV === 'production',
      redact: ['password', 'authorization', 'cookie', 'token'],
    }),
  });
  app.enableCsrfProtection();
  app.enableShutdownHooks();

  const port = Number(process.env.PORT || 3000);
  await app.listen(port);

  new Logger('Bootstrap').log('Application is listening', { port });
}
await bootstrap();
