import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client.js';
import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import type { PasswordHasher } from './password-hasher.service.js';

describe('AuthService', () => {
  const usersService = { create: vi.fn(), findByEmailWithPassword: vi.fn() };
  const passwordHasher = { hash: vi.fn(), verify: vi.fn(), verifyAgainstDummy: vi.fn() };
  const jwtService = { signAsync: vi.fn() };
  const service = new AuthService(
    usersService as unknown as UsersService,
    passwordHasher as unknown as PasswordHasher,
    jwtService as unknown as JwtService,
  );

  const publicUser = { id: 'u1', email: 'jane@example.com', fullName: 'Jane Doe' };
  const storedUser = { ...publicUser, passwordHash: 'stored-hash', createdAt: new Date(), updatedAt: new Date() };

  beforeEach(() => {
    vi.resetAllMocks();
    jwtService.signAsync.mockResolvedValue('signed.jwt.token');
  });

  describe('signup', () => {
    const dto = { email: 'jane@example.com', fullName: 'Jane Doe', password: 'Secret#123' };

    it('stores a hash (never the plain password) and returns the user with a token', async () => {
      passwordHasher.hash.mockResolvedValue('new-hash');
      usersService.create.mockResolvedValue(publicUser);

      const result = await service.signup(dto);

      expect(usersService.create).toHaveBeenCalledWith({
        email: dto.email,
        fullName: dto.fullName,
        passwordHash: 'new-hash',
      });
      expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 'u1' });
      expect(result).toEqual({ user: publicUser, accessToken: 'signed.jwt.token' });
    });

    it('turns a duplicate email (P2002) into 409 Conflict', async () => {
      passwordHasher.hash.mockResolvedValue('new-hash');
      usersService.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint', { code: 'P2002', clientVersion: 'test' }),
      );

      await expect(service.signup(dto)).rejects.toThrow(
        new ConflictException('Email is already registered'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('rethrows unexpected database errors unchanged', async () => {
      const dbDown = new Error('connection lost');
      passwordHasher.hash.mockResolvedValue('new-hash');
      usersService.create.mockRejectedValue(dbDown);

      await expect(service.signup(dto)).rejects.toBe(dbDown);
    });
  });

  describe('signin', () => {
    const dto = { email: 'jane@example.com', password: 'Secret#123' };

    it('returns the public user and a token for correct credentials', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(storedUser);
      passwordHasher.verify.mockResolvedValue(true);

      const result = await service.signin(dto);

      expect(passwordHasher.verify).toHaveBeenCalledWith('Secret#123', 'stored-hash');
      expect(result).toEqual({ user: publicUser, accessToken: 'signed.jwt.token' });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('rejects a wrong password with the generic message', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(storedUser);
      passwordHasher.verify.mockResolvedValue(false);

      await expect(service.signin(dto)).rejects.toThrow(
        new UnauthorizedException('Invalid email or password'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('rejects an unknown email with the same message, after a dummy hash check', async () => {
      usersService.findByEmailWithPassword.mockResolvedValue(null);
      passwordHasher.verifyAgainstDummy.mockResolvedValue(false);

      await expect(service.signin(dto)).rejects.toThrow(
        new UnauthorizedException('Invalid email or password'),
      );
      expect(passwordHasher.verifyAgainstDummy).toHaveBeenCalledWith('Secret#123');
      expect(passwordHasher.verify).not.toHaveBeenCalled();
    });
  });
});
