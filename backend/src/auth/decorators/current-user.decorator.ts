import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { PublicUser } from '../../users/users.service.js';

/**
 * Injects the authenticated user (set on the request by JwtStrategy.validate) into a handler:
 *   me(@CurrentUser() user: PublicUser)
 * Only valid on routes behind the JWT guard.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): PublicUser =>
    ctx.switchToHttp().getRequest<Request>().user as PublicUser,
);
