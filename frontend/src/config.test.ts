import { afterEach, describe, expect, it, vi } from 'vitest';

// config.ts reads the environment when it is first imported, so each test re-imports it.
async function loadConfig() {
  vi.resetModules();
  return (await import('./config')).config;
}

describe('config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('strips trailing slashes from VITE_API_URL', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000/api/');

    expect((await loadConfig()).apiUrl).toBe('http://localhost:3000/api');
  });

  it('fails at startup with a helpful message when VITE_API_URL is missing', async () => {
    vi.stubEnv('VITE_API_URL', '');

    await expect(loadConfig()).rejects.toThrow('VITE_API_URL is not set');
  });
});
