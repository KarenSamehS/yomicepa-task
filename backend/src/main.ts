import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { API_PREFIX, configureApp } from './app.setup.js';
import { ACCESS_TOKEN_COOKIE } from './auth/auth.constants.js';
import { EnvironmentVariables, NodeEnv } from './config/env.validation.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

  configureApp(app);
  // Run onModuleDestroy hooks (e.g. close the DB pool) on SIGTERM/SIGINT.
  app.enableShutdownHooks();

  // API docs are a development aid; they are not exposed in production.
  if (config.get('NODE_ENV', { infer: true }) !== NodeEnv.Production) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Task Manager API')
        .setDescription(
          'Authentication and personal task management. Auth uses an httpOnly cookie: call ' +
            '`POST /api/auth/signin` (or signup) here and the browser sends the cookie on later requests.',
        )
        .setVersion('1.0')
        .addCookieAuth(ACCESS_TOKEN_COOKIE)
        .build(),
    );
    SwaggerModule.setup(`${API_PREFIX}/docs`, app, document);
  }

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`API listening on http://localhost:${port}/${API_PREFIX}`, 'Bootstrap');
}
await bootstrap();
