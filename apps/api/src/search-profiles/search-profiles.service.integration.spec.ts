import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { PrismaService } from '@phf/database';
import type { DatabaseConfig } from '@phf/database';
import { createMigratedTestDatabase } from '../testing/sqlite-test-db';
import type { TestDatabase } from '../testing/sqlite-test-db';
import { SearchProfilesService } from './search-profiles.service';

describe('SearchProfilesService (integration, real SQLite)', () => {
  let db: TestDatabase;
  let prisma: PrismaService;
  let service: SearchProfilesService;

  beforeAll(async () => {
    db = createMigratedTestDatabase();
    const config = {
      get: () => db.databaseUrl,
    } as unknown as ConfigService<DatabaseConfig, true>;
    prisma = new PrismaService(config);
    await prisma.onModuleInit();
    service = new SearchProfilesService(prisma);
  }, 30_000);

  afterAll(async () => {
    await prisma.onModuleDestroy();
    db.cleanup();
  });

  it('exposes the seeded source catalog', async () => {
    const sources = await prisma.source.findMany();

    expect(sources).toHaveLength(7);
    expect(sources.map((source) => source.code).sort()).toEqual([
      'dot-property',
      'lamudi',
      'ninety-nine',
      'olx',
      'pinhome',
      'rumah-com',
      'rumah123',
    ]);
  });

  it('creates a profile and keeps keywords and sources', async () => {
    const created = await service.create({
      name: 'Rumah Jaksel',
      locationName: 'Kebayoran Baru',
      latitude: -6.24,
      longitude: 106.8,
      radiusKm: 5,
      priceMin: 5_000_000,
      priceMax: 15_000_000,
      bedroomsMin: 3,
      includeKeywords: ['kolam', 'garasi'],
      sourceCodes: ['olx', 'rumah123'],
    });

    expect(created.sources.map((source) => source.code).sort()).toEqual([
      'olx',
      'rumah123',
    ]);
    expect(created.includeKeywords).toEqual(['kolam', 'garasi']);
    await expect(service.get(created.id)).resolves.toEqual(created);
    await expect(service.list()).resolves.toContainEqual(created);
  });

  it('applies defaults on create', async () => {
    const created = await service.create({
      name: 'Profil default',
      locationName: 'Bandung',
    });

    expect(created.rentPeriod).toBe('MONTHLY');
    expect(created.isActive).toBe(true);
    expect(created.includeKeywords).toEqual([]);
    expect(created.excludeKeywords).toEqual([]);
    expect(created.sources).toEqual([]);
    expect(created.latitude).toBeNull();
  });

  it('rejects a radius without coordinates', async () => {
    const attempt = service.create({
      name: 'Tanpa koordinat',
      locationName: 'Surabaya',
      radiusKm: 5,
    });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
    await expect(attempt).rejects.toMatchObject({
      response: { issues: [{ path: 'radiusKm' }] },
    });
  });

  it('rejects unknown source codes', async () => {
    const attempt = service.create({
      name: 'Sumber asing',
      locationName: 'Medan',
      sourceCodes: ['tidak-ada'],
    });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
    await expect(attempt).rejects.toMatchObject({
      response: { issues: [{ path: 'sourceCodes' }] },
    });
  });

  it('rejects a reversed price range', async () => {
    const attempt = service.create({
      name: 'Harga terbalik',
      locationName: 'Semarang',
      priceMin: 10_000_000,
      priceMax: 5_000_000,
    });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updates fields, replaces sources and toggles active', async () => {
    const created = await service.create({
      name: 'Profil update',
      locationName: 'Depok',
      sourceCodes: ['olx'],
    });

    const updated = await service.update(created.id, {
      name: 'Profil update baru',
      isActive: false,
      sourceCodes: ['rumah123', 'lamudi'],
    });

    expect(updated.name).toBe('Profil update baru');
    expect(updated.isActive).toBe(false);
    expect(updated.sources.map((source) => source.code).sort()).toEqual([
      'lamudi',
      'rumah123',
    ]);
  });

  it('clears every source when an empty list is sent', async () => {
    const created = await service.create({
      name: 'Profil tanpa sumber',
      locationName: 'Yogyakarta',
      sourceCodes: ['olx', 'pinhome'],
    });

    const updated = await service.update(created.id, { sourceCodes: [] });

    expect(updated.sources).toEqual([]);
    await expect(
      prisma.searchProfileSource.count({
        where: { searchProfileId: created.id },
      }),
    ).resolves.toBe(0);
  });

  it('validates the merged profile on a partial update', async () => {
    const created = await service.create({
      name: 'Profil gabungan',
      locationName: 'Bekasi',
      latitude: -6.2,
      longitude: 106.8,
      radiusKm: 3,
    });

    const attempt = service.update(created.id, { radiusKm: 4 });
    await expect(attempt).resolves.toMatchObject({ radiusKm: 4 });

    const broken = service.update(created.id, { latitude: null });
    await expect(broken).rejects.toBeInstanceOf(BadRequestException);

    const unchanged = await service.get(created.id);
    expect(unchanged.radiusKm).toBe(4);
    expect(unchanged.latitude).toBe(-6.2);
  });

  it('does not modify anything when a partial update is invalid', async () => {
    const created = await service.create({
      name: 'Tidak berubah',
      locationName: 'Tangerang',
      priceMin: 5_000_000,
      priceMax: 8_000_000,
    });

    await expect(
      service.update(created.id, { priceMax: 1_000_000 }),
    ).rejects.toBeInstanceOf(BadRequestException);

    const unchanged = await service.get(created.id);
    expect(unchanged.priceMax).toBe(8_000_000);
  });

  it('deletes a profile and its source links', async () => {
    const created = await service.create({
      name: 'Profil hapus',
      locationName: 'Bogor',
      sourceCodes: ['olx'],
    });

    await service.remove(created.id);

    await expect(service.get(created.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      prisma.searchProfileSource.count({
        where: { searchProfileId: created.id },
      }),
    ).resolves.toBe(0);
    await expect(service.remove(created.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
