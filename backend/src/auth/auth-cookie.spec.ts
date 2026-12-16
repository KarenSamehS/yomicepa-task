import { accessTokenCookieOptions, clearAccessTokenCookieOptions } from './auth-cookie.js';

describe('auth cookie options', () => {
  it('sets a hardened cookie whose lifetime matches the token', () => {
    expect(accessTokenCookieOptions({ secure: true, maxAgeSeconds: 3600 })).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/api',
      maxAge: 3_600_000,
    });
  });

  it('clears with the same name-scoping attributes it was set with', () => {
    const set = accessTokenCookieOptions({ secure: false, maxAgeSeconds: 60 });
    const clear = clearAccessTokenCookieOptions({ secure: false });

    expect(clear).toEqual({
      httpOnly: set.httpOnly,
      secure: set.secure,
      sameSite: set.sameSite,
      path: set.path,
    });
  });
});
