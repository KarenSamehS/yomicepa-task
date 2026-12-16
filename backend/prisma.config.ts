// Configuration for the Prisma CLI (migrate, generate, studio). Not used by the running app,
// which reads DATABASE_URL through the validated Nest ConfigService instead.
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
    // Scratch database `prisma migrate dev` uses to detect schema drift
    // (created by docker/mysql/init/01-extra-databases.sh).
    shadowDatabaseUrl: process.env['SHADOW_DATABASE_URL'],
  },
});
