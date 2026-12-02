import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../health/health.controller';
import { ListingsController } from '../listings/listings.controller';
import { SearchProfilesController } from '../search-profiles/search-profiles.controller';
import { SourcesController } from '../sources/sources.controller';
import { createMigratedTestDatabase } from '../testing/sqlite-test-db';
import type { TestDatabase } from '../testing/sqlite-test-db';

describe('AppModule (integration)', () => {
  let db: TestDatabase;
  let moduleRef: TestingModule;
  const previousDatabaseUrl = process.env['DATABASE_URL'];

  beforeAll(async () => {
    db = createMigratedTestDatabase();
    process.env['DATABASE_URL'] = db.databaseUrl;

    // ConfigModule.forRoot() validates process.env while the module file is
    // evaluated, so AppModule must be imported after DATABASE_URL is set.
    const { AppModule } = await import('./app.module.js');
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();
  }, 30_000);

  afterAll(async () => {
    await moduleRef.close();
    db.cleanup();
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

  it('serves the seeded source catalog', async () => {
    const sources = await moduleRef.get(SourcesController).list();

    expect(sources).toHaveLength(7);
  });

  it('creates a listing through the controller', async () => {
    const created = await moduleRef.get(ListingsController).create({
      sourceCode: 'olx',
      title: 'Listing integrasi',
      url: 'https://example.com/integration-listing',
    });

    expect(created.id).toBeTruthy();
    expect(created.source.code).toBe('olx');
    expect(created.favorite).toBeNull();
  });

  it('creates a search profile through the controller', async () => {
    const created = await moduleRef.get(SearchProfilesController).create({
      name: 'Profil integrasi',
      locationName: 'Jakarta Pusat',
      sourceCodes: ['olx'],
    });

    expect(created.id).toBeTruthy();
    expect(created.sources.map((source) => source.code)).toEqual(['olx']);
  });
});
