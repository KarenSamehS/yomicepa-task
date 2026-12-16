import { Injectable } from '@nestjs/common';
import type { Prisma, User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * The user fields that are safe to expose. Every query that feeds an API response
 * selects only these, so the password hash can never leak by accident.
 */
const publicUserSelect = {
  id: true,
  email: true,
  fullName: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

export interface CreateUserData {
  email: string;
  fullName: string;
  passwordHash: string;
}

/** Data access for users. Business rules (hashing, duplicate handling) live in AuthService. */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Includes the password hash: only for verifying credentials at sign-in.
   * Never return this object from a controller.
   */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findPublicById(id: string): Promise<PublicUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  }

  /** Throws Prisma P2002 if the email is already taken (handled by the caller). */
  create(data: CreateUserData): Promise<PublicUser> {
    return this.prisma.user.create({ data, select: publicUserSelect });
  }
}
