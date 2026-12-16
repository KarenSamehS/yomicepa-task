import { ApiProperty } from '@nestjs/swagger';
import type { ErrorResponseBody } from '../filters/all-exceptions.filter.js';

/** Swagger documentation of the error shape produced by AllExceptionsFilter. */
export class ErrorResponseDto implements ErrorResponseBody {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['email must be a valid email address'],
    description: 'A message, or the list of validation messages for 400 responses.',
  })
  message: string | string[];

  @ApiProperty({ example: '/api/auth/signup' })
  path: string;

  @ApiProperty({ example: '2026-12-16T09:00:00.000Z' })
  timestamp: string;
}
