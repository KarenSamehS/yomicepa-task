import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Every route requires authentication by default (the JWT guard is global).
 * This decorator is the explicit, greppable opt-out, e.g. for signup and signin.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
