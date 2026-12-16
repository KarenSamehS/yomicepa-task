import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AUTH_RATE_LIMIT } from '../src/auth/auth.constants.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

describe('Auth rate limiting (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp({ rateLimiting: true });
    await resetDatabase(app);
  });

  afterAll(async () => {
    await app.close();
  });

  // Each sign-in for the unknown email still runs a full bcrypt comparison (cost 12, ~0.3-0.6 s;
  // that's the timing protection), so the 10 attempts alone take ~5 s: right at Vitest's
  // default 5 s timeout, which made this test fail on a busy machine.
  const SIGNIN_TEST_TIMEOUT_MS = 30_000;

  it(
    `blocks sign-in attempts beyond ${AUTH_RATE_LIMIT.limit} per minute with 429`,
    async () => {
      const attempt = () =>
        request(app.getHttpServer())
          .post('/api/auth/signin')
          .send({ email: 'victim@example.com', password: 'Guess#123' });

      // Sequential, like a script guessing passwords; each one is a normal 401.
      for (let i = 0; i < AUTH_RATE_LIMIT.limit; i++) {
        await attempt().expect(401);
      }

      const blocked = await attempt().expect(429);
      expect(blocked.body).toMatchObject({
        statusCode: 429,
        error: 'Too Many Requests',
        message: 'Too many attempts, please try again later',
      });
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    },
    SIGNIN_TEST_TIMEOUT_MS,
  );

  it(`blocks signup attempts beyond ${AUTH_RATE_LIMIT.limit} per minute with 429`, async () => {
    // Guards run before validation, so even rejected (400) requests count: a script
    // spamming junk is throttled too. Empty bodies also keep this test fast (no hashing).
    const attempt = () => request(app.getHttpServer()).post('/api/auth/signup').send({});

    for (let i = 0; i < AUTH_RATE_LIMIT.limit; i++) {
      await attempt().expect(400);
    }

    await attempt().expect(429);
  });

  it('does not rate-limit GET /api/auth/me', async () => {
    for (let i = 0; i < AUTH_RATE_LIMIT.limit + 5; i++) {
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    }
  });
});
