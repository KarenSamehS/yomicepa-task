import { describe, expect, it } from 'vitest';
import { ApiError } from '../lib/api-client';
import { shouldRetry } from './query-client';

describe('shouldRetry', () => {
  it.each([400, 401, 404, 409, 429])('does not retry a %i', (status) => {
    expect(shouldRetry(0, new ApiError(status, ['x']))).toBe(false);
  });

  it.each([0, 500, 503])('retries a %i up to two times', (status) => {
    const error = new ApiError(status, ['x']);

    expect(shouldRetry(0, error)).toBe(true);
    expect(shouldRetry(1, error)).toBe(true);
    expect(shouldRetry(2, error)).toBe(false);
  });
});
