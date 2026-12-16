import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import TestAgent from 'supertest/lib/agent.js';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

/** Signs a new user up and returns an agent that carries their auth cookie. */
async function signedInAgent(app: INestApplication<App>, email: string): Promise<TestAgent> {
  const agent = request.agent(app.getHttpServer());
  await agent
    .post('/api/auth/signup')
    .send({ email, fullName: email.split('@')[0], password: 'Secret#123' })
    .expect(201);
  return agent;
}

describe('Tasks (e2e)', () => {
  let app: INestApplication<App>;
  let alice: TestAgent;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
    alice = await signedInAgent(app, 'alice@example.com');
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires authentication on every task route', async () => {
    const anonymous = request(app.getHttpServer());
    const id = '00000000-0000-4000-8000-000000000000';

    await anonymous.get('/api/tasks').expect(401);
    await anonymous.post('/api/tasks').send({ title: 'x' }).expect(401);
    await anonymous.get(`/api/tasks/${id}`).expect(401);
    await anonymous.patch(`/api/tasks/${id}`).send({ title: 'x' }).expect(401);
    await anonymous.delete(`/api/tasks/${id}`).expect(401);
  });

  it('create -> read -> update -> toggle -> delete', async () => {
    const created = await alice
      .post('/api/tasks')
      .send({ title: '  Buy milk ', description: '2 litres' })
      .expect(201);
    expect(created.body).toEqual({
      id: expect.any(String),
      title: 'Buy milk',
      description: '2 litres',
      isCompleted: false,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(created.body).not.toHaveProperty('userId');
    const id = created.body.id as string;

    await alice.get(`/api/tasks/${id}`).expect(200, created.body);

    const edited = await alice
      .patch(`/api/tasks/${id}`)
      .send({ title: 'Buy oat milk', description: null })
      .expect(200);
    expect(edited.body).toMatchObject({ title: 'Buy oat milk', description: null, isCompleted: false });
    expect(edited.body.createdAt).toBe(created.body.createdAt);
    expect(Date.parse(edited.body.updatedAt)).toBeGreaterThan(Date.parse(created.body.updatedAt));

    const completed = await alice.patch(`/api/tasks/${id}`).send({ isCompleted: true }).expect(200);
    expect(completed.body).toMatchObject({ title: 'Buy oat milk', isCompleted: true });

    const reopened = await alice.patch(`/api/tasks/${id}`).send({ isCompleted: false }).expect(200);
    expect(reopened.body.isCompleted).toBe(false);

    await alice.delete(`/api/tasks/${id}`).expect(204);
    await alice.get(`/api/tasks/${id}`).expect(404);
  });

  it('stores and returns non-ASCII text intact (accents, Arabic, emoji)', async () => {
    // Only the real database can catch this: emoji need 4-byte utf8mb4 columns.
    const title = 'Ünïcødé مهمة 😀';
    const description = 'Écrire le rapport ✅ — 截止日期 🗓️';

    const created = await alice.post('/api/tasks').send({ title, description }).expect(201);
    const fetched = await alice.get(`/api/tasks/${created.body.id}`).expect(200);

    expect(fetched.body).toMatchObject({ title, description });
  });

  it('lists tasks newest first', async () => {
    for (const title of ['first', 'second', 'third']) {
      await alice.post('/api/tasks').send({ title }).expect(201);
    }

    const list = await alice.get('/api/tasks').expect(200);

    expect(list.body.map((t: { title: string }) => t.title)).toEqual(['third', 'second', 'first']);
  });

  describe('isolation between users', () => {
    let bob: TestAgent;
    let aliceTaskId: string;

    beforeEach(async () => {
      bob = await signedInAgent(app, 'bob@example.com');
      const res = await alice.post('/api/tasks').send({ title: "Alice's secret" }).expect(201);
      aliceTaskId = res.body.id as string;
    });

    it("does not show Alice's tasks in Bob's list", async () => {
      const list = await bob.get('/api/tasks').expect(200);

      expect(list.body).toEqual([]);
    });

    it("returns 404 (not 403) when Bob reads, updates or deletes Alice's task", async () => {
      const responses = [
        await bob.get(`/api/tasks/${aliceTaskId}`).expect(404),
        await bob.patch(`/api/tasks/${aliceTaskId}`).send({ title: 'hacked', isCompleted: true }).expect(404),
        await bob.delete(`/api/tasks/${aliceTaskId}`).expect(404),
      ];
      // Same body as a task that doesn't exist at all: nothing reveals that it does.
      for (const res of responses) {
        expect(res.body).toMatchObject({ statusCode: 404, error: 'Not Found', message: 'Task not found' });
      }

      // ...and Alice's task is untouched.
      const own = await alice.get(`/api/tasks/${aliceTaskId}`).expect(200);
      expect(own.body).toMatchObject({ title: "Alice's secret", isCompleted: false });
    });

    it('cannot create a task for someone else via the body', async () => {
      await bob.post('/api/tasks').send({ title: 'x', userId: 'alice-id' }).expect(400);
    });

    it("deleting a user's account removes their tasks (cascade)", async () => {
      const prisma = app.get(PrismaService);
      await prisma.user.delete({ where: { email: 'alice@example.com' } });

      expect(await prisma.task.count({ where: { id: aliceTaskId } })).toBe(0);
    });
  });

  describe('validation', () => {
    it('rejects invalid create bodies with all messages', async () => {
      const res = await alice
        .post('/api/tasks')
        .send({ title: '   ', description: 'x'.repeat(2001), isCompleted: true })
        .expect(400);

      expect(res.body.message).toEqual(
        expect.arrayContaining([
          'title must not be empty',
          'description must be shorter than or equal to 2000 characters',
          'property isCompleted should not exist',
        ]),
      );
    });

    it('rejects an empty PATCH body', async () => {
      const { body } = await alice.post('/api/tasks').send({ title: 'T' }).expect(201);

      const res = await alice.patch(`/api/tasks/${body.id}`).send({}).expect(400);
      expect(res.body.message).toBe('At least one of title, description or isCompleted is required');
    });

    it('rejects a null title on PATCH (would otherwise hit the NOT NULL column as a 500)', async () => {
      const { body } = await alice.post('/api/tasks').send({ title: 'T' }).expect(201);

      await alice.patch(`/api/tasks/${body.id}`).send({ title: null }).expect(400);
    });

    it('rejects a malformed id with 400 before touching the database', async () => {
      const res = await alice.get('/api/tasks/not-a-uuid').expect(400);

      expect(res.body.message).toMatch(/uuid/i);
    });

    it('returns 404 "Task not found" for a well-formed id that does not exist', async () => {
      const missing = '00000000-0000-4000-8000-000000000000';

      const responses = [
        await alice.get(`/api/tasks/${missing}`).expect(404),
        await alice.patch(`/api/tasks/${missing}`).send({ title: 'x' }).expect(404),
        await alice.delete(`/api/tasks/${missing}`).expect(404),
      ];
      for (const res of responses) {
        expect(res.body).toMatchObject({ statusCode: 404, error: 'Not Found', message: 'Task not found' });
      }
    });

    it('accepts a title of exactly 200 characters and rejects 201', async () => {
      await alice.post('/api/tasks').send({ title: 'x'.repeat(200) }).expect(201);
      await alice.post('/api/tasks').send({ title: 'x'.repeat(201) }).expect(400);
    });
  });
});
