import { vi } from 'vitest';

/** The base URL tests run with (vite.config.ts test.env). */
const API_URL = 'http://api.test/api';

export interface Reply {
  status: number;
  body?: unknown;
}

/** A fixed reply, or a function of the request body (may return a promise, to hold the reply). */
type Handler = Reply | ((body: unknown) => Reply | Promise<Reply>);

export interface RecordedCall {
  /** e.g. "POST /auth/signin" */
  request: string;
  body: unknown;
}

/** A body in the API's standard error shape. */
export function apiError(status: number, message: string | string[], error = 'Error'): Reply {
  return { status, body: { statusCode: status, error, message, path: '/', timestamp: '' } };
}

/**
 * Replaces fetch with a fake API answering only the given routes ("METHOD /path").
 * Returns the list of requests made, so tests can check what was (or wasn't) sent.
 * A request with no fake gets a 500 naming it, so it shows up as a visible error.
 */
export function mockApi(routes: Record<string, Handler>): RecordedCall[] {
  const calls: RecordedCall[] = [];

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const request = `${init.method ?? 'GET'} ${url.replace(API_URL, '')}`;
      const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ request, body });

      const handler = routes[request];
      if (!handler) {
        // Surfaces as a visible failure instead of a silent "server unreachable".
        return new Response(JSON.stringify(apiError(500, `No fake for ${request}`).body), {
          status: 500,
        });
      }
      const reply = typeof handler === 'function' ? await handler(body) : handler;
      return reply.status === 204
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(reply.body), {
            status: reply.status,
            headers: { 'Content-Type': 'application/json' },
          });
    }),
  );

  return calls;
}
