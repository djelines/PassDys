import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { INestApplication } from '@nestjs/common';
import { z } from 'zod';
import 'nest-zod/swagger';
import { AppModule } from './app.module.js';

z.config(z.locales.fr());

/**
 * Serves the API Swagger documentation on /docs.
 * @param app - the NestJS application to document
 */
function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle("API Pass'Dys")
    .setVersion('0.0.1')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
}

/**
 * Creates the NestJS application and starts it on the configured port.
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  if (process.env.NODE_ENV !== 'production') {
    setupSwagger(app);
  }
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
