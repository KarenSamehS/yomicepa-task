import 'dotenv/config';
import { defineConfig } from 'vitest/config';

// e2e tests run against their own database and wipe it between tests, so they must
// never see the development DATABASE_URL.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run e2e tests (see backend/.env.example).');
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    setupFiles: ['reflect-metadata'],
    // Applies migrations to the test database once, before any test file runs.
    globalSetup: ['./test/global-setup.ts'],
    // Real environment variables win over .env in the app's ConfigModule, so these
    // override the development values for the app under test. Everything the tests rely on
    // is fixed here: the suite only needs TEST_DATABASE_URL, not a filled-in dev .env.
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: testDatabaseUrl,
      // Test-only signing key; never used outside this suite.
      JWT_SECRET: 'e2e-test-secret-not-used-anywhere-else-0123456789',
      JWT_EXPIRES_IN_SECONDS: '3600',
      CORS_ORIGIN: 'http://localhost:5173',
      // Test clients send cookies over plain HTTP.
      COOKIE_SECURE: 'false',
    },
    // Test files share one database; running them one at a time avoids cross-file interference.
    fileParallelism: false,
  },
});
