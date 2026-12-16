import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

const jane = { email: 'jane@example.com', fullName: 'Jane Doe', password: 'Secret#123' };

/** All Set-Cookie headers of a response as one string (for attribute assertions). */
function setCookie(res: request.Response): string {
  const header = res.headers['set-cookie'] as string[] | string | undefined;
  return Array.isArray(header) ? header.join('\n') : (header ?? '');
}

function base64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<INestApplication<App>['getHttpServer']>;

  beforeAll(async () => {
    app = await createTestApp();
    http = app.getHttpServer();
  });

  beforeEach(async () => {
    await resetDatabase(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/auth/signup', () => {
    it('creates the user, returns it without the password hash, and sets the auth cookie', async () => {
      const res = await request(http)
        .post('/api/auth/signup')
        .send({ ...jane, email: '  Jane@Example.com ' })
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'jane@example.com',
        fullName: 'Jane Doe',
      });
      const cookie = setCookie(res);
      expect(cookie).toMatch(/access_token=[^;]+/);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Strict');
      expect(cookie).toContain('Path=/api');
      expect(cookie).toContain('Max-Age=3600');
    });

    it('stores a bcrypt hash, not the password', async () => {
      await request(http).post('/api/auth/signup').send(jane).expect(201);

      const stored = await app.get(PrismaService).user.findUniqueOrThrow({ where: { email: jane.email } });
      expect(stored.passwordHash).not.toBe(jane.password);
      expect(stored.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    });

    it('rejects an email that is already registered, regardless of case', async () => {
      await request(http).post('/api/auth/signup').send(jane).expect(201);

      const res = await request(http)
        .post('/api/auth/signup')
        .send({ ...jane, email: 'JANE@example.com' })
        .expect(409);

      expect(res.body.message).toBe('Email is already registered');
    });

    it('lets exactly one of two simultaneous signups with the same email succeed', async () => {
      // Both requests pass any "does this email exist?" check before either inserts;
      // only the database's unique index can stop the second one.
      const [a, b] = await Promise.all([
        request(http).post('/api/auth/signup').send(jane),
        request(http).post('/api/auth/signup').send({ ...jane, email: 'JANE@example.com' }),
      ]);

      expect([a.status, b.status].sort((x, y) => x - y)).toEqual([201, 409]);
      const conflict = a.status === 409 ? a : b;
      expect(conflict.body.message).toBe('Email is already registered');
      expect(await app.get(PrismaService).user.count()).toBe(1);
    });

    it('rejects an invalid body with every validation message', async () => {
      const res = await request(http)
        .post('/api/auth/signup')
        .send({ email: 'nope', fullName: ' ', password: 'short', role: 'admin' })
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'email must be a valid email address',
          'fullName must not be empty',
          'password must be at least 8 characters long',
          'property role should not exist',
        ]),
      );
      expect(setCookie(res)).not.toContain('access_token');
    });
  });

  describe('POST /api/auth/signin', () => {
    beforeEach(async () => {
      await request(http).post('/api/auth/signup').send(jane).expect(201);
    });

    it('signs in with correct credentials and sets the auth cookie', async () => {
      const res = await request(http)
        .post('/api/auth/signin')
        .send({ email: 'JANE@example.com', password: jane.password })
        .expect(200);

      expect(res.body).toEqual({ id: expect.any(String), email: jane.email, fullName: jane.fullName });
      expect(setCookie(res)).toMatch(/access_token=[^;]+;.*HttpOnly/);
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
      const wrongPassword = await request(http)
        .post('/api/auth/signin')
        .send({ email: jane.email, password: 'Wrong#123' })
        .expect(401);
      const unknownEmail = await request(http)
        .post('/api/auth/signin')
        .send({ email: 'nobody@example.com', password: jane.password })
        .expect(401);

      expect(wrongPassword.body.message).toBe('Invalid email or password');
      expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
      expect(setCookie(wrongPassword)).not.toContain('access_token');
    });
  });

  describe('session: GET /api/auth/me and POST /api/auth/signout', () => {
    it('full flow: signup -> me -> signout -> me is rejected', async () => {
      const agent = request.agent(http); // keeps cookies between requests, like a browser

      await agent.post('/api/auth/signup').send(jane).expect(201);

      const me = await agent.get('/api/auth/me').expect(200);
      expect(me.body).toEqual({ id: expect.any(String), email: jane.email, fullName: jane.fullName });

      const signout = await agent.post('/api/auth/signout').expect(204);
      expect(setCookie(signout)).toMatch(/access_token=;.*Expires=Thu, 01 Jan 1970/);

      await agent.get('/api/auth/me').expect(401);
    });

    it('signout works without being signed in', async () => {
      await request(http).post('/api/auth/signout').expect(204);
    });

    it('rejects requests without a token', async () => {
      const res = await request(http).get('/api/auth/me').expect(401);

      expect(res.body).toMatchObject({ statusCode: 401, error: 'Unauthorized' });
    });

    it('ignores a token sent in the Authorization header (cookie only)', async () => {
      const signup = await request(http).post('/api/auth/signup').send(jane).expect(201);
      const token = /access_token=([^;]+)/.exec(setCookie(signup))![1];

      await request(http).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
    });

    describe('rejects forged or invalid tokens', () => {
      let userId: string;
      let jwt: JwtService;

      beforeEach(async () => {
        const res = await request(http).post('/api/auth/signup').send(jane).expect(201);
        userId = res.body.id as string;
        jwt = app.get(JwtService);
      });

      const meWithToken = (token: string) =>
        request(http).get('/api/auth/me').set('Cookie', `access_token=${token}`);

      it('accepts a genuine token (control case)', async () => {
        await meWithToken(await jwt.signAsync({ sub: userId })).expect(200);
      });

      it('rejects a tampered payload', async () => {
        const [header, , signature] = (await jwt.signAsync({ sub: userId })).split('.');
        const forged = `${header}.${base64url({ sub: 'someone-else' })}.${signature}`;

        await meWithToken(forged).expect(401);
      });

      it('rejects a token signed with another secret', async () => {
        const token = await jwt.signAsync({ sub: userId }, { secret: 'x'.repeat(32) });

        await meWithToken(token).expect(401);
      });

      it('rejects an unsigned "alg: none" token', async () => {
        const token = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: userId })}.`;

        await meWithToken(token).expect(401);
      });

      it('rejects an expired token', async () => {
        const token = await jwt.signAsync({ sub: userId }, { expiresIn: -10 });

        await meWithToken(token).expect(401);
      });

      it('rejects a valid token whose user was deleted', async () => {
        const token = await jwt.signAsync({ sub: userId });
        await app.get(PrismaService).user.delete({ where: { id: userId } });

        await meWithToken(token).expect(401);
      });
    });
  });
});
