import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  PASSWORD_LETTER,
  PASSWORD_MAX_BYTES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_NUMBER,
  PASSWORD_SPECIAL,
} from '../password.policy.js';
import { normalizeEmail, trimString } from '../../common/transforms.js';

export class SignupDto {
  @ApiProperty({ example: 'jane@example.com', maxLength: 255 })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(255)
  email: string;

  @ApiProperty({ example: 'Jane Doe', maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'fullName must not be empty' })
  @MaxLength(100)
  fullName: string;

  @ApiProperty({
    example: 'Secret#123',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    description: 'At least 8 characters, with at least one letter, one number and one special character.',
  })
  // Deliberately not trimmed: spaces are legitimate password characters.
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: 'password must be at least 8 characters long' })
  @MaxLength(PASSWORD_MAX_LENGTH, { message: 'password must be at most 64 characters long' })
  @IsByteLength(0, PASSWORD_MAX_BYTES, { message: 'password is too long' })
  @Matches(PASSWORD_LETTER, { message: 'password must contain at least one letter' })
  @Matches(PASSWORD_NUMBER, { message: 'password must contain at least one number' })
  @Matches(PASSWORD_SPECIAL, { message: 'password must contain at least one special character' })
  password: string;
}
