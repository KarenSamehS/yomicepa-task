import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { trimString, trimToNull } from '../../common/transforms.js';
import { TASK_DESCRIPTION_MAX_LENGTH, TASK_TITLE_MAX_LENGTH } from '../task.constants.js';

/**
 * Body of PATCH /api/tasks/:id - a partial update: only the fields sent are changed.
 *
 * `@IsOptional()` skips validation for both undefined AND null. That is right for
 * `description` (null clears it) but wrong for `title` and `isCompleted`, whose columns
 * are NOT NULL: a null would pass validation and fail in the database as a 500.
 * They use `@ValidateIf(value !== undefined)` instead, so "absent" is allowed but null is not.
 */
export class UpdateTaskDto {
  @ApiPropertyOptional({ example: 'Buy groceries and fruit', maxLength: TASK_TITLE_MAX_LENGTH })
  @ValidateIf((_dto, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'title must not be empty' })
  @MaxLength(TASK_TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({
    example: 'Milk, eggs, bread, apples',
    maxLength: TASK_DESCRIPTION_MAX_LENGTH,
    nullable: true,
    description: 'Send null (or an empty string) to clear the description.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(TASK_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({ example: true })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsBoolean()
  isCompleted?: boolean;
}

/** True when the body changes nothing (e.g. `{}`): such a PATCH is rejected as a client error. */
export function isEmptyUpdate(dto: UpdateTaskDto): boolean {
  return Object.values(dto).every((value) => value === undefined);
}
