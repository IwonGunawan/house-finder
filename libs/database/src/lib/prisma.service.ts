import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client.js';
import { resolveSqlitePath } from './sqlite-path.js';

export interface DatabaseConfig {
  DATABASE_URL: string;
}

/**
 * The API process is the only writer of the SQLite file. WAL keeps reads
 * non-blocking, and busy_timeout makes the rare lock contention (for example
 * Prisma Studio or a backup reading the file) wait instead of failing.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService<DatabaseConfig, true>) {
    const filePath = resolveSqlitePath(
      config.get('DATABASE_URL', { infer: true }),
    );
    mkdirSync(dirname(filePath), { recursive: true });
    super({ adapter: new PrismaBetterSqlite3({ url: `file:${filePath}` }) });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    await this.$queryRaw`PRAGMA journal_mode = WAL`;
    await this.$queryRaw`PRAGMA synchronous = NORMAL`;
    await this.$queryRaw`PRAGMA foreign_keys = ON`;
    await this.$queryRaw`PRAGMA busy_timeout = 5000`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
