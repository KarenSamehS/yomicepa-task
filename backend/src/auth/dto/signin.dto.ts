import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { PASSWORD_MAX_LENGTH } from '../password.policy.js';
import { normalizeEmail } from '../../common/transforms.js';

/**
 * Sign-in only checks shape, not the password rules: rejecting a password for "missing a
 * number" here would tell an attacker something about the policy, and every wrong password
 * should simply be "Invalid email or password".
 */
export class SigninDto {
  @ApiProperty({ example: 'jane@example.com' })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(255)
  email: string;

  @ApiProperty({ example: 'Secret#123' })
  @IsString()
  @IsNotEmpty()
  // Upper bound so nobody can make the server hash a megabyte-long string.
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;
}
