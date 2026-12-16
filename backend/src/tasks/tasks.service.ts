import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { isEmptyUpdate, UpdateTaskDto } from './dto/update-task.dto.js';

/** The task fields returned by the API (everything except the owner's id). */
const taskSelect = {
  id: true,
  title: true,
  description: true,
  isCompleted: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskSelect;

export type TaskView = Prisma.TaskGetPayload<{ select: typeof taskSelect }>;

/**
 * Task CRUD for one user at a time.
 *
 * Ownership rule: every query includes `userId` in its WHERE clause, so a user can only
 * ever read or change their own rows - there is no "load, then check the owner" step that
 * could be forgotten. Another user's task is indistinguishable from a missing one: 404.
 */
@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first; id breaks ties between tasks created in the same millisecond. */
  findAll(userId: string): Promise<TaskView[]> {
    return this.prisma.task.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: taskSelect,
    });
  }

  async findOne(userId: string, id: string): Promise<TaskView> {
    const task = await this.prisma.task.findFirst({ where: { id, userId }, select: taskSelect });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  create(userId: string, dto: CreateTaskDto): Promise<TaskView> {
    return this.prisma.task.create({
      data: { title: dto.title, description: dto.description ?? null, userId },
      select: taskSelect,
    });
  }

  async update(userId: string, id: string, dto: UpdateTaskDto): Promise<TaskView> {
    if (isEmptyUpdate(dto)) {
      throw new BadRequestException('At least one of title, description or isCompleted is required');
    }
    try {
      // `where` combines the primary key with the owner: if either doesn't match, no row is
      // updated and Prisma throws P2025. Fields left undefined are not changed.
      return await this.prisma.task.update({
        where: { id, userId },
        data: { title: dto.title, description: dto.description, isCompleted: dto.isCompleted },
        select: taskSelect,
      });
    } catch (error) {
      throw this.notFoundIfMissing(error);
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    try {
      await this.prisma.task.delete({ where: { id, userId } });
    } catch (error) {
      throw this.notFoundIfMissing(error);
    }
  }

  /** Turns Prisma's "record not found" (P2025) into a 404; leaves other errors unchanged. */
  private notFoundIfMissing(error: unknown): unknown {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return new NotFoundException('Task not found');
    }
    return error;
  }
}
