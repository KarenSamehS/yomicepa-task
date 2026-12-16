import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

interface TestAppOptions {
  /**
   * Rate limiting is off by default: the suites sign up many users from the same IP
   * within seconds. The rate-limit test turns it back on.
   */
  rateLimiting?: boolean;
}

/** Boots the real application (same module tree and HTTP pipeline as main.ts). */
export async function createTestApp({ rateLimiting = false }: TestAppOptions = {}): Promise<
  INestApplication<App>
> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (!rateLimiting) {
    builder.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true });
  }
  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

/** Deletes all rows, children first. Only ever runs against the *_test database. */
export async function resetDatabase(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
}
