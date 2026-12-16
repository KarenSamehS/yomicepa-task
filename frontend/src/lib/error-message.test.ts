import { describe, expect, it } from 'vitest';
import { ApiError } from './api-client';
import { errorMessage } from './error-message';

describe('errorMessage', () => {
  it("shows each of the API's messages on its own line", () => {
    expect(errorMessage(new ApiError(400, ['title must not be empty', 'title must be a string']))).toBe(
      'title must not be empty\ntitle must be a string',
    );
  });

  it('falls back to a generic message for anything else (never a raw exception text)', () => {
    expect(errorMessage(new TypeError('x is undefined'))).toBe('Something went wrong. Please try again.');
  });
});
