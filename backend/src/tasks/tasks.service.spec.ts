import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

describe('TasksService', () => {
  const prisma = {
    task: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new TasksService(prisma as unknown as PrismaService);

  const userId = 'user-1';
  const taskId = 'task-1';
  const task = {
    id: taskId,
    title: 'Buy milk',
    description: null,
    isCompleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const notFound = () =>
    new Prisma.PrismaClientKnownRequestError('Record not found', { code: 'P2025', clientVersion: 'test' });
  const updateDto = (fields: Partial<UpdateTaskDto>) => Object.assign(new UpdateTaskDto(), fields);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('findAll', () => {
    it("lists only the user's tasks, newest first, without the owner id", async () => {
      prisma.task.findMany.mockResolvedValue([task]);

      await expect(service.findAll(userId)).resolves.toEqual([task]);

      const args = prisma.task.findMany.mock.calls[0][0];
      expect(args.where).toEqual({ userId });
      expect(args.orderBy).toEqual([{ createdAt: 'desc' }, { id: 'desc' }]);
      expect(args.select).not.toHaveProperty('userId');
    });
  });

  describe('findOne', () => {
    it('scopes the lookup to the owner', async () => {
      prisma.task.findFirst.mockResolvedValue(task);

      await expect(service.findOne(userId, taskId)).resolves.toEqual(task);
      expect(prisma.task.findFirst.mock.calls[0][0].where).toEqual({ id: taskId, userId });
    });

    it("returns 404 when the task doesn't exist or belongs to someone else", async () => {
      prisma.task.findFirst.mockResolvedValue(null);

      await expect(service.findOne(userId, taskId)).rejects.toThrow(new NotFoundException('Task not found'));
    });
  });

  describe('create', () => {
    it('assigns the task to the caller, never to a user from the request body', async () => {
      prisma.task.create.mockResolvedValue(task);

      await service.create(userId, { title: 'Buy milk' });

      expect(prisma.task.create.mock.calls[0][0].data).toEqual({
        title: 'Buy milk',
        description: null,
        userId,
      });
    });
  });

  describe('update', () => {
    it('updates only the sent fields, scoped to the owner', async () => {
      prisma.task.update.mockResolvedValue({ ...task, isCompleted: true });

      await service.update(userId, taskId, updateDto({ isCompleted: true }));

      const args = prisma.task.update.mock.calls[0][0];
      expect(args.where).toEqual({ id: taskId, userId });
      expect(args.data).toEqual({ title: undefined, description: undefined, isCompleted: true });
    });

    it('rejects an update that changes nothing', async () => {
      await expect(service.update(userId, taskId, updateDto({}))).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.task.update).not.toHaveBeenCalled();
    });

    it("returns 404 when no row matches (missing or someone else's)", async () => {
      prisma.task.update.mockRejectedValue(notFound());

      await expect(service.update(userId, taskId, updateDto({ title: 'x' }))).rejects.toThrow(
        new NotFoundException('Task not found'),
      );
    });

    it('rethrows unexpected errors unchanged', async () => {
      const dbDown = new Error('connection lost');
      prisma.task.update.mockRejectedValue(dbDown);

      await expect(service.update(userId, taskId, updateDto({ title: 'x' }))).rejects.toBe(dbDown);
    });
  });

  describe('remove', () => {
    it('deletes scoped to the owner', async () => {
      prisma.task.delete.mockResolvedValue(task);

      await service.remove(userId, taskId);

      expect(prisma.task.delete).toHaveBeenCalledWith({ where: { id: taskId, userId } });
    });

    it("returns 404 when no row matches (missing or someone else's)", async () => {
      prisma.task.delete.mockRejectedValue(notFound());

      await expect(service.remove(userId, taskId)).rejects.toThrow(new NotFoundException('Task not found'));
    });
  });
});
