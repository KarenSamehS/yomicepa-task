import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import type { EnvironmentVariables } from '../config/env.validation.js';
import type { PublicUser } from '../users/users.service.js';
import { accessTokenCookieOptions, clearAccessTokenCookieOptions } from './auth-cookie.js';
import { ACCESS_TOKEN_COOKIE } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { SigninDto } from './dto/signin.dto.js';
import { SignupDto } from './dto/signup.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly cookieSecure: boolean;
  private readonly tokenLifetimeSeconds: number;

  constructor(
    private readonly authService: AuthService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.cookieSecure = config.get('COOKIE_SECURE', { infer: true });
    this.tokenLifetimeSeconds = config.get('JWT_EXPIRES_IN_SECONDS', { infer: true });
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create an account',
    description: 'Creates the user and signs them in: the response sets the httpOnly `access_token` cookie.',
  })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Validation failed' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Email is already registered' })
  @ApiTooManyRequestsResponse({ type: ErrorResponseDto, description: 'More than 10 attempts per minute' })
  async signup(
    @Body() dto: SignupDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponseDto> {
    const { user, accessToken } = await this.authService.signup(dto);
    this.setAuthCookie(res, accessToken);
    return user;
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('signin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in',
    description: 'Sets the httpOnly `access_token` cookie on success.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Validation failed' })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Invalid email or password' })
  @ApiTooManyRequestsResponse({ type: ErrorResponseDto, description: 'More than 10 attempts per minute' })
  async signin(
    @Body() dto: SigninDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponseDto> {
    const { user, accessToken } = await this.authService.signin(dto);
    this.setAuthCookie(res, accessToken);
    return user;
  }

  /**
   * Public on purpose: clearing the cookie is harmless, and a user whose token has
   * already expired must still be able to sign out cleanly.
   * Note: the JWT itself stays valid until it expires (stateless tokens; see README).
   */
  @Public()
  @Post('signout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign out', description: 'Clears the `access_token` cookie.' })
  @ApiNoContentResponse({ description: 'Cookie cleared' })
  signout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(ACCESS_TOKEN_COOKIE, clearAccessTokenCookieOptions({ secure: this.cookieSecure }));
  }

  /** The signed-in user. Used by the frontend to restore the session and show "Welcome, [name]". */
  @Get('me')
  @ApiCookieAuth(ACCESS_TOKEN_COOKIE)
  @ApiOperation({ summary: 'Get the signed-in user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Missing, invalid or expired token' })
  me(@CurrentUser() user: PublicUser): UserResponseDto {
    return user;
  }

  private setAuthCookie(res: Response, accessToken: string): void {
    res.cookie(
      ACCESS_TOKEN_COOKIE,
      accessToken,
      accessTokenCookieOptions({ secure: this.cookieSecure, maxAgeSeconds: this.tokenLifetimeSeconds }),
    );
  }
}
