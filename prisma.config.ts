import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { resolveSqlitePath } from './libs/database/src/lib/sqlite-path';

// `prisma generate` does not need a database, so the URL stays optional here.
const databaseUrl = process.env['DATABASE_URL'] ?? 'file:./data/phf.db';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: `file:${resolveSqlitePath(databaseUrl)}` },
});
