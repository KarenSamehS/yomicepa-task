import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { CreateTaskDto } from './create-task.dto.js';
import { isEmptyUpdate, UpdateTaskDto } from './update-task.dto.js';

// Same options as the global pipe in app.setup.ts.
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

function validate<T>(dto: new () => T, body: unknown): Promise<T> {
  return pipe.transform(body, { type: 'body', metatype: dto }) as Promise<T>;
}

async function errorsFor(dto: new () => unknown, body: unknown): Promise<string[]> {
  try {
    await validate(dto, body);
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { message: string[] }).message;
    }
    throw error;
  }
  return [];
}

describe('CreateTaskDto', () => {
  it('trims title and description', async () => {
    const dto = await validate(CreateTaskDto, { title: '  Buy milk ', description: '  2 litres  ' });

    expect(dto).toMatchObject({ title: 'Buy milk', description: '2 litres' });
  });

  it('accepts a missing description', async () => {
    const dto = await validate(CreateTaskDto, { title: 'Buy milk' });

    expect(dto.description).toBeUndefined();
  });

  it('stores an empty or whitespace-only description as null', async () => {
    expect((await validate(CreateTaskDto, { title: 'T', description: '   ' })).description).toBeNull();
  });

  it.each([
    ['missing', {}, 'title must not be empty'],
    ['whitespace only', { title: '   ' }, 'title must not be empty'],
    ['too long', { title: 'x'.repeat(201) }, 'title must be shorter than or equal to 200 characters'],
    ['not a string', { title: 42 }, 'title must be a string'],
  ])('rejects a title that is %s', async (_case, body, expected) => {
    expect(await errorsFor(CreateTaskDto, body)).toContain(expected);
  });

  it('rejects a description over 2000 characters', async () => {
    expect(await errorsFor(CreateTaskDto, { title: 'T', description: 'x'.repeat(2001) })).toContain(
      'description must be shorter than or equal to 2000 characters',
    );
  });

  it('does not accept isCompleted, userId or id on create (no mass assignment)', async () => {
    const errors = await errorsFor(CreateTaskDto, {
      title: 'T',
      isCompleted: true,
      userId: 'someone-else',
      id: 'x',
    });

    expect(errors).toEqual(
      expect.arrayContaining([
        'property isCompleted should not exist',
        'property userId should not exist',
        'property id should not exist',
      ]),
    );
  });
});

describe('UpdateTaskDto', () => {
  it('accepts a partial update', async () => {
    const dto = await validate(UpdateTaskDto, { isCompleted: true });

    expect(dto.isCompleted).toBe(true);
    expect(dto.title).toBeUndefined();
  });

  it('accepts null to clear the description', async () => {
    expect((await validate(UpdateTaskDto, { description: null })).description).toBeNull();
  });

  it.each([
    ['null title', { title: null }, 'title must be a string'],
    ['empty title', { title: '  ' }, 'title must not be empty'],
    ['null isCompleted', { isCompleted: null }, 'isCompleted must be a boolean value'],
    ['string "true" for isCompleted', { isCompleted: 'true' }, 'isCompleted must be a boolean value'],
  ])('rejects %s', async (_case, body, expected) => {
    expect(await errorsFor(UpdateTaskDto, body)).toContain(expected);
  });

  it('rejects changing the owner', async () => {
    expect(await errorsFor(UpdateTaskDto, { userId: 'someone-else' })).toContain(
      'property userId should not exist',
    );
  });
});

describe('isEmptyUpdate', () => {
  it('is true for an empty body', async () => {
    expect(isEmptyUpdate(await validate(UpdateTaskDto, {}))).toBe(true);
  });

  it('is false when any field is sent, including null or false', async () => {
    expect(isEmptyUpdate(await validate(UpdateTaskDto, { description: null }))).toBe(false);
    expect(isEmptyUpdate(await validate(UpdateTaskDto, { isCompleted: false }))).toBe(false);
  });
});
