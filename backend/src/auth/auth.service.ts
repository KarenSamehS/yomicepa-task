import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client.js';
import { PublicUser, UsersService } from '../users/users.service.js';
import { JwtPayload } from './auth.constants.js';
import { SigninDto } from './dto/signin.dto.js';
import { SignupDto } from './dto/signup.dto.js';
import { PasswordHasher } from './password-hasher.service.js';

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
}

/**
 * Authentication rules: account creation, credential checks and token issuing.
 * HTTP concerns (cookies, status codes) stay in AuthController.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
  ) {}

  /** Creates the account and signs the user in straight away. */
  async signup(dto: SignupDto): Promise<AuthResult> {
    const passwordHash = await this.passwordHasher.hash(dto.password);

    let user: PublicUser;
    try {
      user = await this.usersService.create({
        email: dto.email,
        fullName: dto.fullName,
        passwordHash,
      });
    } catch (error) {
      // The unique index is the source of truth: it also catches two simultaneous
      // signups with the same email, which a "check first, then insert" could not.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }

    return { user, accessToken: await this.issueToken(user.id) };
  }

  /**
   * Same error and (roughly) same duration whether the email is unknown or the password is
   * wrong, so sign-in can't be used to discover which emails have accounts.
   */
  async signin(dto: SigninDto): Promise<AuthResult> {
    const user = await this.usersService.findByEmailWithPassword(dto.email);

    const passwordMatches = user
      ? await this.passwordHasher.verify(dto.password, user.passwordHash)
      : await this.passwordHasher.verifyAgainstDummy(dto.password);

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      user: { id: user.id, email: user.email, fullName: user.fullName },
      accessToken: await this.issueToken(user.id),
    };
  }

  private issueToken(userId: string): Promise<string> {
    const payload: JwtPayload = { sub: userId };
    return this.jwtService.signAsync(payload);
  }
}
