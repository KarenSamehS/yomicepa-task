import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from './api-client';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('expected the request to fail');
}

describe('api client', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('sends JSON with credentials to the configured API URL and returns the body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: '1', title: 'T' }));

    const result = await api.post('/tasks', { title: 'T' });

    expect(result).toEqual({ id: '1', title: 'T' });
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/tasks', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":"T"}',
    });
  });

  it('sends no body or Content-Type on GET, but still sends credentials', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, []));

    await api.get('/tasks');

    expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/tasks', {
      method: 'GET',
      credentials: 'include',
      headers: undefined,
      body: undefined,
    });
  });

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api.delete('/tasks/1')).resolves.toBeUndefined();
  });

  it('turns a validation error into an ApiError with every message', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        statusCode: 400,
        error: 'Bad Request',
        message: ['title must not be empty', 'description is too long'],
      }),
    );

    const error = await caught(api.post('/tasks', {}));

    expect(error.status).toBe(400);
    expect(error.messages).toEqual(['title must not be empty', 'description is too long']);
  });

  it('wraps a single error message in a list', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, { statusCode: 401, error: 'Unauthorized', message: 'Invalid email or password' }),
    );

    const error = await caught(api.post('/auth/signin', {}));

    expect(error.status).toBe(401);
    expect(error.messages).toEqual(['Invalid email or password']);
  });

  it('falls back to a generic message when the error body is not from the API', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }));

    const error = await caught(api.get('/tasks'));

    expect(error.status).toBe(502);
    expect(error.messages).toEqual(['Request failed with status 502']);
  });

  it('reports status 0 when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await caught(api.get('/tasks'));

    expect(error.status).toBe(0);
    expect(error.messages).toEqual(['Could not reach the server. Please try again.']);
  });
});
