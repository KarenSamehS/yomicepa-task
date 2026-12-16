import { ApiProperty } from '@nestjs/swagger';

/** A task as the API returns it. The owner's id is omitted: it is always the caller. */
export class TaskResponseDto {
  @ApiProperty({ example: '9b2e7c1a-4f3d-4e8a-b6c5-0d1e2f3a4b5c', format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Buy groceries' })
  title: string;

  @ApiProperty({ example: 'Milk, eggs, bread', nullable: true, type: String })
  description: string | null;

  @ApiProperty({ example: false })
  isCompleted: boolean;

  @ApiProperty({ example: '2026-12-16T09:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-12-16T09:30:00.000Z' })
  updatedAt: Date;
}
