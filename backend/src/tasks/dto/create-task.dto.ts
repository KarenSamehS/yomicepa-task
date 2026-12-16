import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { trimString, trimToNull } from '../../common/transforms.js';
import { TASK_DESCRIPTION_MAX_LENGTH, TASK_TITLE_MAX_LENGTH } from '../task.constants.js';

/** Body of POST /api/tasks. New tasks always start incomplete, so isCompleted is not accepted. */
export class CreateTaskDto {
  @ApiProperty({ example: 'Buy groceries', maxLength: TASK_TITLE_MAX_LENGTH })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'title must not be empty' })
  @MaxLength(TASK_TITLE_MAX_LENGTH)
  title: string;

  @ApiPropertyOptional({
    example: 'Milk, eggs, bread',
    maxLength: TASK_DESCRIPTION_MAX_LENGTH,
    nullable: true,
    description: 'Optional. Empty or whitespace-only is stored as null.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(TASK_DESCRIPTION_MAX_LENGTH)
  description?: string | null;
}
