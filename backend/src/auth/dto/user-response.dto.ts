import { ApiProperty } from '@nestjs/swagger';
import type { PublicUser } from '../../users/users.service.js';

/** The user as the API returns it (documentation for Swagger; never includes the password hash). */
export class UserResponseDto implements PublicUser {
  @ApiProperty({ example: '3f1c2a9e-8b0d-4c6e-9a51-2d7f0e4b6c13', format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'jane@example.com' })
  email: string;

  @ApiProperty({ example: 'Jane Doe' })
  fullName: string;
}
