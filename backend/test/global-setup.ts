import { execSync } from 'node:child_process';

/**
 * Runs once before the e2e suite: checks the target is really a test database, then brings
 * its schema up to date with the committed migrations (the same command production uses).
 */
export default function setup(): void {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set.');
  }

  // The tests delete every row between tests. Refuse to run against anything that
  // doesn't look like a dedicated test database.
  const databaseName = new URL(url).pathname.slice(1);
  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Refusing to run e2e tests against "${databaseName}": the database name must end with "_test".`,
    );
  }

  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}
