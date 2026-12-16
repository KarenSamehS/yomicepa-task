import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

/**
 * Work factor: each +1 doubles the time to compute a hash (and to brute-force one).
 * 12 takes about 0.5 s per hash with bcryptjs (measured in the unit tests): acceptable for
 * sign-up/sign-in, and what makes offline guessing of a leaked hash expensive.
 */
export const BCRYPT_COST = 12;

/** Wraps bcrypt so the rest of the app never deals with the algorithm or its settings. */
@Injectable()
export class PasswordHasher {
  /**
   * A valid hash of a random value, computed once. Sign-in compares against it when the
   * email doesn't exist, so "unknown email" takes as long as "wrong password" and response
   * timing can't reveal which emails are registered.
   */
  private readonly dummyHash = bcrypt.hashSync(crypto.randomUUID(), BCRYPT_COST);

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_COST);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /** Burn the same time as a real verification; always false. */
  async verifyAgainstDummy(password: string): Promise<false> {
    await bcrypt.compare(password, this.dummyHash);
    return false;
  }
}
