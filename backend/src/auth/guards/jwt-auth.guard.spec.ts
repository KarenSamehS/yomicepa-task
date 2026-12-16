import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const context = {
    getHandler: () => () => undefined,
    getClass: () => class {},
  } as unknown as ExecutionContext;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lets @Public() routes through without checking a token', async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(true) } as unknown as Reflector;
    const passportCheck = vi.spyOn(AuthGuard('jwt').prototype, 'canActivate');

    // canActivate may return a boolean or a Promise; await handles both.
    expect(await new JwtAuthGuard(reflector).canActivate(context)).toBe(true);
    expect(passportCheck).not.toHaveBeenCalled();
  });

  it('delegates every other route to the passport JWT check', async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(undefined) } as unknown as Reflector;
    const passportCheck = vi
      .spyOn(AuthGuard('jwt').prototype, 'canActivate')
      .mockResolvedValue(false);

    expect(await new JwtAuthGuard(reflector).canActivate(context)).toBe(false);
    expect(passportCheck).toHaveBeenCalledWith(context);
  });
});
