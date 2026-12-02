import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { PrismaService } from '@phf/database';
import type { DatabaseConfig } from '@phf/database';
import { ListingChangeRecorder } from '@phf/monitoring-engine';
import { SourcesService } from '../sources/sources.service';
import { createMigratedTestDatabase } from '../testing/sqlite-test-db';
import type { TestDatabase } from '../testing/sqlite-test-db';
import { ListingsService } from './listings.service';

describe('ListingsService (integration, real SQLite)', () => {
  let db: TestDatabase;
  let prisma: PrismaService;
  let service: ListingsService;
  let sources: SourcesService;

  beforeAll(async () => {
    db = createMigratedTestDatabase();
    const config = {
      get: () => db.databaseUrl,
    } as unknown as ConfigService<DatabaseConfig, true>;
    prisma = new PrismaService(config);
    await prisma.onModuleInit();
    service = new ListingsService(prisma, new ListingChangeRecorder());
    sources = new SourcesService(prisma);
  }, 30_000);

  beforeEach(async () => {
    await prisma.favorite.deleteMany();
    await prisma.listing.deleteMany();
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
    db.cleanup();
  });

  it('creates a URL-only listing with honest null metadata', async () => {
    const created = await service.create({
      sourceCode: 'olx',
      url: 'https://www.olx.co.id/item/rumah-1',
    });

    expect(created.source.code).toBe('olx');
    expect(created.title).toBeNull();
    expect(created.price).toBeNull();
    expect(created.rentPeriod).toBeNull();
    expect(created.status).toBeNull();
    expect(created.lastVerifiedAt).toBeNull();
    expect(created.favorite).toBeNull();
    expect(created.firstSeenAt).toMatch(/Z$/);
  });

  it('creates a complete listing and reads it back', async () => {
    const created = await service.create({
      sourceCode: 'rumah123',
      externalId: 'R123-1',
      url: 'https://www.rumah123.com/rumah/1',
      title: 'Rumah Kebayoran',
      description: 'Dua lantai',
      price: 12_000_000,
      rentPeriod: 'MONTHLY',
      locationName: 'Kebayoran Baru',
      latitude: -6.2415,
      longitude: 106.7996,
      bedrooms: 3,
      bathrooms: 2,
      landArea: 120,
      buildingArea: 90,
      listedAt: '2026-11-28T00:00:00.000Z',
      status: 'ACTIVE',
    });

    await expect(service.get(created.id)).resolves.toEqual(created);
    await expect(service.list()).resolves.toContainEqual(created);
  });

  it('requires a title or URL and a complete coordinate pair', async () => {
    await expect(
      service.create({ sourceCode: 'olx', locationName: 'Bandung' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    const attempt = service.create({
      sourceCode: 'olx',
      title: 'Rumah',
      latitude: -6.2,
    });
    await expect(attempt).rejects.toMatchObject({
      response: { issues: [{ path: 'latitude' }] },
    });
  });

  it('rejects duplicate URLs after normalization', async () => {
    await service.create({
      sourceCode: 'olx',
      url: 'https://example.com/rumah/?utm_source=newsletter',
    });

    const attempt = service.create({
      sourceCode: 'olx',
      url: 'https://example.com/rumah',
    });
    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
    await expect(attempt).rejects.toMatchObject({
      response: { issues: [{ path: 'url' }] },
    });
  });

  it('rejects a duplicate external ID within the same source', async () => {
    await service.create({
      sourceCode: 'olx',
      externalId: 'EXT-1',
      title: 'Satu',
    });

    await expect(
      service.create({
        sourceCode: 'olx',
        externalId: 'EXT-1',
        title: 'Dua',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    await expect(
      service.create({
        sourceCode: 'lamudi',
        externalId: 'EXT-1',
        title: 'Tiga',
      }),
    ).resolves.toMatchObject({ source: { code: 'lamudi' } });
  });

  it('validates the merged identity on partial updates', async () => {
    const created = await service.create({
      sourceCode: 'olx',
      url: 'https://example.com/rumah',
      title: 'Rumah',
    });

    await expect(
      service.update(created.id, { title: null }),
    ).resolves.toMatchObject({ title: null, url: 'https://example.com/rumah' });

    await expect(
      service.update(created.id, { url: null }),
    ).rejects.toBeInstanceOf(BadRequestException);

    const unchanged = await service.get(created.id);
    expect(unchanged.url).toBe('https://example.com/rumah');

    await expect(
      service.update(created.id, { latitude: -6.2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('changes source and clears nullable fields', async () => {
    const created = await service.create({
      sourceCode: 'olx',
      title: 'Rumah',
      price: 5_000_000,
      rentPeriod: 'MONTHLY',
      status: 'ACTIVE',
    });

    const updated = await service.update(created.id, {
      sourceCode: 'pinhome',
      price: null,
      rentPeriod: null,
      status: null,
    });

    expect(updated.source.code).toBe('pinhome');
    expect(updated.price).toBeNull();
    expect(updated.rentPeriod).toBeNull();
    expect(updated.status).toBeNull();
  });

  it('creates, updates and removes a favorite', async () => {
    const created = await service.create({
      sourceCode: 'olx',
      title: 'Rumah favorit',
    });

    const favorite = await service.setFavorite(created.id, {});
    expect(favorite.shortlistStatus).toBe('NEW');
    expect(favorite.note).toBeNull();

    const updated = await service.setFavorite(created.id, {
      note: '  Hubungi pemilik  ',
      shortlistStatus: 'CONTACTED',
    });
    expect(updated.note).toBe('Hubungi pemilik');
    expect(updated.shortlistStatus).toBe('CONTACTED');
    await expect(service.get(created.id)).resolves.toMatchObject({
      favorite: { shortlistStatus: 'CONTACTED' },
    });

    await service.removeFavorite(created.id);
    await expect(service.get(created.id)).resolves.toMatchObject({
      favorite: null,
    });
  });

  it('deletes favorites together with their listing', async () => {
    const created = await service.create({
      sourceCode: 'olx',
      title: 'Rumah',
    });
    await service.setFavorite(created.id, { shortlistStatus: 'VISITED' });

    await service.remove(created.id);

    await expect(service.get(created.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      prisma.favorite.count({ where: { listingId: created.id } }),
    ).resolves.toBe(0);
  });

  it('imports valid CSV rows and reports the rest', async () => {
    const result = await service.importCsv(
      [
        'source,title,url,externalId,price',
        'olx,Rumah Satu,https://example.com/satu,EXT-1,5000000',
        'Rumah123,Rumah Dua,https://example.com/dua,EXT-2,7000000',
        'olx,Duplikat,https://example.com/satu?utm_source=email,,6000000',
        'tidak-ada,Rumah Tiga,https://example.com/tiga,,8000000',
        'olx,,,,',
      ].join('\n'),
    );

    expect(result.imported).toBe(2);
    expect(result.skipped).toBe(1);
    expect(result.errors).toHaveLength(2);
    expect(result.errors.map((error) => error.row)).toEqual([5, 6]);
    expect(result.errors[0].message).toContain('tidak dikenal');
    expect(result.errors[1].message).toContain('judul atau URL');
    await expect(prisma.listing.count()).resolves.toBe(2);
  });

  it('imports rows that reference a source by code or name', async () => {
    const result = await service.importCsv(
      'sumber,judul,url\nolx,Satu,https://example.com/1\n99.co,Dua,https://example.com/2',
    );

    expect(result).toEqual({ imported: 2, skipped: 0, errors: [] });
    const rows = await service.list();
    expect(rows.map((row) => row.source.code).sort()).toEqual([
      'ninety-nine',
      'olx',
    ]);
  });

  it('rejects imports above the row limit', async () => {
    const lines = ['source,title'];
    for (let index = 0; index < 501; index += 1) {
      lines.push(`olx,Rumah ${index}`);
    }

    await expect(service.importCsv(lines.join('\n'))).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('updates the integration status of a source', async () => {
    const updated = await sources.update('src_olx', {
      integrationStatus: 'MANUAL_ONLY',
    });

    expect(updated.integrationStatus).toBe('MANUAL_ONLY');
    await expect(
      sources.update('src_unknown', { integrationStatus: 'DISABLED' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
