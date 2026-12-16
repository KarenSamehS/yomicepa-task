import { config } from '../config';

/** Error body the API sends for every failure (see AllExceptionsFilter in the backend). */
interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiErrorBody).statusCode === 'number' &&
    (typeof (value as ApiErrorBody).message === 'string' ||
      Array.isArray((value as ApiErrorBody).message))
  );
}

/**
 * Any failed API call. `status` is the HTTP status, or 0 when the server could not be reached.
 * `messages` is always a list, so forms can show every validation message.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages.join('\n'));
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method,
      // Sends and accepts the httpOnly auth cookie on this cross-origin request.
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch only rejects when there is no HTTP response at all (server down, offline, CORS).
    throw new ApiError(0, ['Could not reach the server. Please try again.']);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    // A proxy or gateway may answer with HTML; fall back to a generic message.
    const messages = isApiErrorBody(data)
      ? [data.message].flat()
      : [`Request failed with status ${response.status}`];
    throw new ApiError(response.status, messages);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};
