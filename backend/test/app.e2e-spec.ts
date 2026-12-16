import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './utils/test-app.js';

/** Smoke test of the global HTTP pipeline (prefix, error format, security headers, CORS). */
describe('Global HTTP pipeline (e2e)', () => {
  let app: INestApplication<App>;
  const allowedOrigin = 'http://localhost:5173';

  beforeAll(async () => {
    app = await createTestApp();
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

  it('returns malformed JSON as a 400 in the standard error format', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signin')
      .set('Content-Type', 'application/json')
      .send('{"email": "a@b.c", ')
      .expect(400);

    expect(res.body).toMatchObject({ statusCode: 400, error: 'Bad Request', path: '/api/auth/signin' });
    expect(JSON.stringify(res.body)).not.toMatch(/at .+\.js:\d+/); // no stack trace
  });

  it('rejects bodies over the 100 KB limit with 413 in the standard error format', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signin')
      .send({ email: 'a@b.c', password: 'x'.repeat(200_000) })
      .expect(413);

    expect(res.body).toMatchObject({ statusCode: 413, error: 'Payload Too Large' });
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
