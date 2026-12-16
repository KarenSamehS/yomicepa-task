import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const prisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };
  const service = new UsersService(prisma as unknown as PrismaService);
  const publicSelect = { id: true, email: true, fullName: true };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('findPublicById selects only public fields', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@x.com', fullName: 'A' });

    await service.findPublicById('u1');

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
      select: publicSelect,
    });
  });

  it('create returns only public fields (never the password hash)', async () => {
    await service.create({ email: 'a@x.com', fullName: 'A', passwordHash: 'hash' });

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'a@x.com', fullName: 'A', passwordHash: 'hash' },
      select: publicSelect,
    });
  });

  it('findByEmailWithPassword looks the user up by email', async () => {
    await service.findByEmailWithPassword('a@x.com');

    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'a@x.com' } });
  });
});
