import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../health/health.controller';

describe('AppModule (integration)', () => {
  let workDir: string;
  let dbPath: string;
  let moduleRef: TestingModule;
  const previousDatabaseUrl = process.env['DATABASE_URL'];

  beforeAll(async () => {
    workDir = mkdtempSync(join(tmpdir(), 'phf-app-'));
    dbPath = join(workDir, 'app.db');
    process.env['DATABASE_URL'] = `file:${dbPath}`;

    // ConfigModule.forRoot() validates process.env while the module file is
    // evaluated, so AppModule must be imported after DATABASE_URL is set.
    const { AppModule } = await import('./app.module.js');
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();
  });

  afterAll(async () => {
    await moduleRef.close();
    rmSync(workDir, { recursive: true, force: true });
    if (previousDatabaseUrl === undefined) {
      delete process.env['DATABASE_URL'];
    } else {
      process.env['DATABASE_URL'] = previousDatabaseUrl;
    }
  });

  it('wires config, database and health end to end', async () => {
    const result = await moduleRef.get(HealthController).check();

    expect(result).toMatchObject({ status: 'ok', database: 'up' });
  });

  it('uses the database file from DATABASE_URL', () => {
    expect(existsSync(dbPath)).toBe(true);
  });
});
