import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.js';
import { EnvironmentVariables } from '../config/env.validation.js';

/**
 * The single Prisma client for the app, managed by Nest's lifecycle.
 * Prisma 7 talks to MySQL through a driver adapter; the MariaDB driver is the
 * one Prisma provides for MySQL-compatible databases.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService<EnvironmentVariables, true>) {
    super({ adapter: new PrismaMariaDb(config.get('DATABASE_URL', { infer: true })) });
  }

  /**
   * Verify the database at startup so a bad connection fails the boot, not the first request.
   * `$connect()` alone is not enough with a driver adapter: it resolves even when no
   * connection can be opened (verified manually). A real query forces a round trip.
   */
  async onModuleInit(): Promise<void> {
    await this.$connect();
    await this.$queryRaw`SELECT 1`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
