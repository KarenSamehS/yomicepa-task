import { describe, expect, it } from 'vitest';
import { taskSchema } from './schemas';

const errors = (input: { title: string; description: string }) => {
  const result = taskSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('taskSchema', () => {
  it('trims both fields, like the API', () => {
    expect(taskSchema.parse({ title: '  Buy milk ', description: ' Semi-skimmed  ' })).toEqual({
      title: 'Buy milk',
      description: 'Semi-skimmed',
    });
  });

  it('turns a blank description into null ("no description")', () => {
    expect(taskSchema.parse({ title: 'Buy milk', description: '  \n ' }).description).toBeNull();
  });

  it('requires a title that is more than whitespace', () => {
    expect(errors({ title: '   ', description: '' })).toEqual(['Title is required']);
  });

  it('limits the title to 200 characters and the description to 2000, counting like the API', () => {
    expect(errors({ title: 'a'.repeat(200), description: 'b'.repeat(2000) })).toEqual([]);
    // An emoji is one character, as the API counts it (two in JavaScript's .length).
    expect(errors({ title: '😀'.repeat(200), description: '😀'.repeat(2000) })).toEqual([]);

    expect(errors({ title: 'a'.repeat(201), description: 'b'.repeat(2001) })).toEqual([
      'Title must be at most 200 characters',
      'Description must be at most 2000 characters',
    ]);
  });
});
