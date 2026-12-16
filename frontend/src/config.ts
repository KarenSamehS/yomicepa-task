/**
 * Build-time configuration. Vite inlines `import.meta.env.VITE_*` when it builds, so a missing
 * value would silently become `undefined` in every request URL. Fail at startup instead.
 */
function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`${name} is not set. Copy frontend/.env.example to frontend/.env and fill it in.`);
  }
  return value;
}

export const config = {
  /** Base URL of the API, including the `/api` prefix, without a trailing slash. */
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL).replace(/\/+$/, ''),
};
