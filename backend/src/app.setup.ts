import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { EnvironmentVariables } from './config/env.validation.js';

export const API_PREFIX = 'api';

/**
 * Global HTTP configuration, shared by main.ts and the e2e tests so that tests
 * exercise exactly the same pipeline as the running app.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

  app.setGlobalPrefix(API_PREFIX);

  // Security headers (CSP, X-Content-Type-Options, HSTS, frameguard, ...).
  app.use(helmet());

  // Only the configured frontend may call the API from a browser, and it may send cookies.
  app.enableCors({
    origin: config.get('CORS_ORIGIN', { infer: true }),
    credentials: true,
  });

  // Parses the Cookie header into req.cookies so the JWT strategy can read the auth cookie.
  // Unsigned: the JWT inside is already signed and verified.
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties without validation decorators...
      forbidNonWhitelisted: true, // ...and reject the request instead of silently ignoring them
      transform: true, // give handlers real DTO instances / typed params
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
}
