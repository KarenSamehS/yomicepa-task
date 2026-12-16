import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { EnvironmentVariables } from '../../config/env.validation.js';
import type { UsersService } from '../../users/users.service.js';
import { extractTokenFromCookie, JwtStrategy } from './jwt.strategy.js';

describe('extractTokenFromCookie', () => {
  const req = (cookies: unknown) => ({ cookies }) as unknown as Request;

  it('returns the access_token cookie', () => {
    expect(extractTokenFromCookie(req({ access_token: 'abc.def.ghi' }))).toBe('abc.def.ghi');
  });

  it.each([
    ['no cookies parsed', undefined],
    ['no access_token cookie', { other: 'x' }],
    ['empty value', { access_token: '' }],
    ['non-string value', { access_token: ['a', 'b'] }],
  ])('returns null when %s', (_case, cookies) => {
    expect(extractTokenFromCookie(req(cookies))).toBeNull();
  });
});

describe('JwtStrategy.validate', () => {
  const config = { get: () => 'x'.repeat(32) } as unknown as ConfigService<EnvironmentVariables, true>;
  const findPublicById = vi.fn();
  const strategy = new JwtStrategy(config, { findPublicById } as unknown as UsersService);

  it('returns the current user for a token whose user still exists', async () => {
    const user = { id: 'u1', email: 'a@x.com', fullName: 'A' };
    findPublicById.mockResolvedValue(user);

    await expect(strategy.validate({ sub: 'u1' })).resolves.toEqual(user);
    expect(findPublicById).toHaveBeenCalledWith('u1');
  });

  it('rejects a valid token whose user no longer exists', async () => {
    findPublicById.mockResolvedValue(null);

    await expect(strategy.validate({ sub: 'deleted' })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
