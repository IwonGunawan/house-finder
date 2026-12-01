import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ConfigService } from '@nestjs/config';
import type { DatabaseConfig } from './prisma.service.js';
import { PrismaService } from './prisma.service.js';

describe('PrismaService (integration, real SQLite file)', () => {
  let workDir: string;
  let dbPath: string;
  let prisma: PrismaService;

  beforeAll(async () => {
    workDir = mkdtempSync(join(tmpdir(), 'phf-db-'));
    dbPath = join(workDir, 'nested', 'test.db');
    const config = {
      get: () => `file:${dbPath}`,
    } as unknown as ConfigService<DatabaseConfig, true>;

    prisma = new PrismaService(config);
    await prisma.onModuleInit();
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    rmSync(workDir, { recursive: true, force: true });
  });

  it('creates the database file including missing parent folders', () => {
    expect(existsSync(dbPath)).toBe(true);
  });

  it('answers a trivial query', async () => {
    const rows = await prisma.$queryRaw<
      { ok: number | bigint }[]
    >`SELECT 1 AS ok`;

    expect(Number(rows[0].ok)).toBe(1);
  });

  it('runs in WAL journal mode', async () => {
    const rows = await prisma.$queryRaw<
      { journal_mode: string }[]
    >`PRAGMA journal_mode`;

    expect(rows[0].journal_mode).toBe('wal');
  });

  it('enforces foreign keys', async () => {
    const rows = await prisma.$queryRaw<
      { foreign_keys: number }[]
    >`PRAGMA foreign_keys`;

    expect(Number(rows[0].foreign_keys)).toBe(1);
  });
});
