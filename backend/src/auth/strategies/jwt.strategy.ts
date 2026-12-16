import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import type { EnvironmentVariables } from '../../config/env.validation.js';
import { PublicUser, UsersService } from '../../users/users.service.js';
import { ACCESS_TOKEN_COOKIE, JWT_ALGORITHM, JwtPayload } from '../auth.constants.js';

/** Reads the token from the httpOnly cookie (never from page JavaScript or the URL). */
export function extractTokenFromCookie(req: Request): string | null {
  const token: unknown = req.cookies?.[ACCESS_TOKEN_COOKIE];
  return typeof token === 'string' && token.length > 0 ? token : null;
}

/**
 * Passport strategy behind the global JWT guard. passport-jwt verifies the signature,
 * the algorithm and the expiry; validate() then runs only for a genuine, unexpired token.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService<EnvironmentVariables, true>,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: extractTokenFromCookie,
      secretOrKey: config.get('JWT_SECRET', { infer: true }),
      algorithms: [JWT_ALGORITHM],
      ignoreExpiration: false,
    });
  }

  /**
   * The token proves who the user *was* when it was issued. Checking the user still exists
   * means a deleted account stops working immediately rather than when the token expires.
   * The result becomes request.user.
   */
  async validate(payload: JwtPayload): Promise<PublicUser> {
    const user = await this.usersService.findPublicById(payload.sub);
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }
}
