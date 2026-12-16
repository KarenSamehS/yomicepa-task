import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

/**
 * Smoke test of the global HTTP pipeline (prefix, error format, security headers, CORS).
 * Boots the real AppModule, so MySQL must be running (docker compose up -d).
 */
describe('Global HTTP pipeline (e2e)', () => {
  let app: INestApplication<App>;
  const allowedOrigin = 'http://localhost:5173';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns unknown routes as a 404 in the standard error format', async () => {
    const res = await request(app.getHttpServer()).get('/api/does-not-exist').expect(404);

    expect(res.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      path: '/api/does-not-exist',
    });
    expect(typeof res.body.message).toBe('string');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('sends security headers from helmet', async () => {
    const res = await request(app.getHttpServer()).get('/api/does-not-exist');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows credentialed CORS only for the configured origin', async () => {
    const allowed = await request(app.getHttpServer())
      .options('/api/anything')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'POST');
    expect(allowed.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const other = await request(app.getHttpServer())
      .options('/api/anything')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'POST');
    // With a fixed origin, the cors package always answers with the configured origin; the
    // browser then blocks any page whose origin doesn't match it. What matters is that a
    // foreign origin is never echoed back.
    expect(other.headers['access-control-allow-origin']).not.toBe('https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBe(allowedOrigin);
  });
});
