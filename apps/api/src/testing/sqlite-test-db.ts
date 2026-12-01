import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export interface TestDatabase {
  databaseUrl: string;
  cleanup(): void;
}

function workspaceRoot(): string {
  const candidates = [process.cwd(), resolve(process.cwd(), '..', '..')];
  const root = candidates.find((dir) =>
    existsSync(join(dir, 'prisma', 'migrations')),
  );
  if (!root) {
    throw new Error(`prisma/migrations not found from ${process.cwd()}`);
  }
  return root;
}

/**
 * Creates a throwaway SQLite file and applies the real migrations to it with
 * `prisma migrate deploy`, so integration tests exercise the same SQL that runs
 * in production (including the source catalog seed).
 */
export function createMigratedTestDatabase(): TestDatabase {
  const root = workspaceRoot();
  const dir = mkdtempSync(join(tmpdir(), 'phf-test-'));
  const databaseUrl = `file:${join(dir, 'test.db')}`;

  execFileSync(
    process.execPath,
    [
      join(root, 'node_modules', 'prisma', 'build', 'index.js'),
      'migrate',
      'deploy',
      '--config',
      'prisma.config.ts',
    ],
    {
      cwd: root,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    },
  );

  return {
    databaseUrl,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}
