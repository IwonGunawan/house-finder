import { resolve } from 'node:path';

const FILE_PREFIX = 'file:';

/**
 * Prisma CLI and the runtime driver adapter resolve relative `file:` URLs
 * differently (config file vs. process cwd). Both sides use this helper so a
 * relative DATABASE_URL always points at the same file: relative to `baseDir`,
 * which defaults to the directory commands are run from (the repository root).
 */
export function resolveSqlitePath(
  databaseUrl: string,
  baseDir: string = process.cwd(),
): string {
  if (!databaseUrl.startsWith(FILE_PREFIX)) {
    throw new Error('DATABASE_URL must be a SQLite URL starting with "file:"');
  }
  return resolve(baseDir, databaseUrl.slice(FILE_PREFIX.length));
}
