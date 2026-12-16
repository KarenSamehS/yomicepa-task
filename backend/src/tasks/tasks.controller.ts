import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import type { PublicUser } from '../users/users.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { TaskResponseDto } from './dto/task-response.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

/**
 * All routes require a signed-in user (global JWT guard; nothing here is @Public).
 * The owner always comes from the token (@CurrentUser), never from the URL or body.
 */
@ApiTags('tasks')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE)
@ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Missing, invalid or expired token' })
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({ summary: "List the signed-in user's tasks (newest first)" })
  @ApiOkResponse({ type: [TaskResponseDto] })
  findAll(@CurrentUser() user: PublicUser): Promise<TaskResponseDto[]> {
    return this.tasksService.findAll(user.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a task (starts incomplete)' })
  @ApiCreatedResponse({ type: TaskResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Validation failed' })
  create(@CurrentUser() user: PublicUser, @Body() dto: CreateTaskDto): Promise<TaskResponseDto> {
    return this.tasksService.create(user.id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one task' })
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'id is not a UUID' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: "Task not found (or not the caller's)" })
  findOne(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TaskResponseDto> {
    return this.tasksService.findOne(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a task',
    description:
      'Partial update: send only the fields to change. Use `{ "isCompleted": true|false }` to mark ' +
      'the task complete or incomplete.',
  })
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Validation failed, empty body, or id is not a UUID' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: "Task not found (or not the caller's)" })
  update(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'id is not a UUID' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: "Task not found (or not the caller's)" })
  remove(@CurrentUser() user: PublicUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.tasksService.remove(user.id, id);
  }
}
