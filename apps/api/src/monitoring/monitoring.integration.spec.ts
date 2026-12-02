import { ConflictException } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '@phf/database';
import { MonitoringEngine } from '@phf/monitoring-engine';
import { ListingsService } from '../listings/listings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SearchProfilesService } from '../search-profiles/search-profiles.service';
import { createMigratedTestDatabase } from '../testing/sqlite-test-db';
import type { TestDatabase } from '../testing/sqlite-test-db';

const KELAPA_GADING = { latitude: -6.1575, longitude: 106.9064 };
const BANDUNG = { latitude: -6.9175, longitude: 107.6191 };

type InternalProcessSource = {
  processSource: (...args: unknown[]) => Promise<unknown>;
};

describe('Monitoring engine (integration, real SQLite)', () => {
  let db: TestDatabase;
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let listings: ListingsService;
  let engine: MonitoringEngine;
  let notifications: NotificationsService;
  let profiles: SearchProfilesService;
  const previousDatabaseUrl = process.env['DATABASE_URL'];

  beforeAll(async () => {
    db = createMigratedTestDatabase();
    process.env['DATABASE_URL'] = db.databaseUrl;

    // ConfigModule validates process.env when AppModule is evaluated.
    const { AppModule } = await import('../app/app.module.js');
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();

    prisma = moduleRef.get(PrismaService);
    listings = moduleRef.get(ListingsService);
    engine = moduleRef.get(MonitoringEngine);
    notifications = moduleRef.get(NotificationsService);
    profiles = moduleRef.get(SearchProfilesService);
  }, 30_000);

  beforeEach(async () => {
    jest.restoreAllMocks();
    await prisma.notification.deleteMany();
    await prisma.monitoringRun.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.searchProfile.deleteMany();
    await profiles.create({
      name: 'Kelapa Gading',
      locationName: 'Kelapa Gading',
      latitude: KELAPA_GADING.latitude,
      longitude: KELAPA_GADING.longitude,
      radiusKm: 5,
      priceMax: 5_000_000,
      rentPeriod: 'MONTHLY',
    });
  });

  afterAll(async () => {
    await moduleRef.close();
    db.cleanup();
    if (previousDatabaseUrl === undefined) {
      delete process.env['DATABASE_URL'];
    } else {
      process.env['DATABASE_URL'] = previousDatabaseUrl;
    }
  });

  function houseInput(
    overrides: Partial<Parameters<ListingsService['create']>[0]> = {},
  ) {
    return {
      sourceCode: 'olx',
      title: 'Rumah 2 kamar dekat stasiun',
      url: 'https://www.olx.co.id/item/rumah-2-kamar',
      locationName: 'Kelapa Gading',
      ...KELAPA_GADING,
      price: 4_000_000,
      rentPeriod: 'MONTHLY' as const,
      bedrooms: 2,
      bathrooms: 1,
      landArea: 60,
      buildingArea: 45,
      ...overrides,
    };
  }

  it('keeps the price timeline and notifies a drop inside a profile', async () => {
    const created = await listings.create(houseInput());
    await listings.update(created.id, { price: 3_500_000 });

    const history = await listings.priceHistory(created.id);
    expect(history.map((entry) => entry.changeType)).toEqual([
      'INITIAL',
      'DECREASE',
    ]);
    expect(history[1]).toMatchObject({
      price: 3_500_000,
      previousPrice: 4_000_000,
    });

    const sent = await notifications.list();
    expect(sent.map((item) => item.type)).toContain('PRICE_DROP');
  });

  it('does not compare amounts across a rent period change', async () => {
    const created = await listings.create(houseInput());
    await listings.update(created.id, {
      price: 40_000_000,
      rentPeriod: 'YEARLY',
    });

    const history = await listings.priceHistory(created.id);
    expect(history.at(-1)?.changeType).toBe('PERIOD_CHANGE');

    const types = (await notifications.list()).map((item) => item.type);
    expect(types).not.toContain('PRICE_INCREASE');
    expect(types).not.toContain('PRICE_DROP');
    expect(types).toContain('LISTING_UPDATED');
  });

  it('records a price that disappears without inventing a value', async () => {
    const created = await listings.create(houseInput());
    await listings.update(created.id, { price: null });

    const history = await listings.priceHistory(created.id);
    expect(history.at(-1)).toMatchObject({
      changeType: 'UNAVAILABLE',
      price: null,
    });
  });

  it('keeps history but skips notifications outside every active profile', async () => {
    const created = await listings.create(
      houseInput({
        title: 'Rumah di Bandung',
        url: 'https://www.olx.co.id/item/rumah-bandung',
        ...BANDUNG,
        locationName: 'Bandung',
      }),
    );
    await listings.update(created.id, { price: 3_000_000 });

    expect(await listings.priceHistory(created.id)).toHaveLength(2);
    expect(await notifications.list()).toEqual([]);
  });

  it('verifies a listing and maps NOT_FOUND to NOT_DETECTED, not rented', async () => {
    const found = await listings.create(houseInput());
    expect(found.classification).toMatchObject({
      newlyDiscovered: true,
      verification: null,
      needsVerification: true,
    });

    const verified = await listings.verify(found.id, { result: 'FOUND' });
    expect(verified.status).toBe('ACTIVE');
    expect(verified.lastVerifiedAt).not.toBeNull();
    expect(verified.classification.needsVerification).toBe(false);

    const missing = await listings.verify(found.id, { result: 'NOT_FOUND' });
    expect(missing.status).toBe('NOT_DETECTED');
    expect(missing.classification.verification).toBe('NOT_DETECTED');

    const observations = await prisma.listingObservation.findMany({
      where: { listingId: found.id },
      orderBy: { observedAt: 'asc' },
    });
    expect(observations.map((row) => row.origin)).toEqual([
      'MANUAL_ENTRY',
      'MANUAL_VERIFICATION',
      'MANUAL_VERIFICATION',
    ]);
    expect(observations.map((row) => row.result)).toEqual([
      null,
      'FOUND',
      'NOT_FOUND',
    ]);
  });

  it('flags a likely duplicate across sources without merging', async () => {
    const original = await listings.create(houseInput());
    const copy = await listings.create(
      houseInput({
        sourceCode: 'rumah123',
        title: 'Rumah 2 kamar dekat stasiun Kelapa Gading',
        url: 'https://www.rumah123.com/properti/rumah-2-kamar',
      }),
    );
    await listings.create(
      houseInput({
        title: 'Kos putri murah',
        url: 'https://www.olx.co.id/item/kos-putri',
        ...BANDUNG,
        locationName: 'Bandung',
        price: 900_000,
        bedrooms: 1,
        bathrooms: 1,
        landArea: 20,
        buildingArea: 15,
      }),
    );

    const candidates = await listings.duplicates(original.id);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      confidence: 'HIGH',
      listing: { id: copy.id },
    });

    expect(await prisma.listing.count()).toBe(3);
  });

  it('runs monitoring once per discovery and does not repeat notifications', async () => {
    await listings.create(houseInput());

    const first = await engine.runMonitoring('MANUAL');
    expect(first).toMatchObject({
      status: 'SUCCEEDED',
      trigger: 'MANUAL',
      listingsChecked: 1,
      newlyDiscovered: 1,
    });
    expect(first.finishedAt).not.toBeNull();

    const firstTypes = (await notifications.list()).map((item) => item.type);
    expect(firstTypes).toEqual(
      expect.arrayContaining([
        'LISTING_FOUND',
        'VERIFICATION_NEEDED',
        'MONITORING_SUCCEEDED',
      ]),
    );

    await engine.runMonitoring('MANUAL');
    const secondTypes = (await notifications.list()).map((item) => item.type);
    expect(secondTypes.filter((type) => type === 'LISTING_FOUND')).toHaveLength(
      1,
    );
    expect(
      secondTypes.filter((type) => type === 'VERIFICATION_NEEDED'),
    ).toHaveLength(1);
    expect(
      secondTypes.filter((type) => type === 'MONITORING_SUCCEEDED'),
    ).toHaveLength(2);
  });

  it('flags a possible duplicate once per pair during a run', async () => {
    await listings.create(houseInput());
    await listings.create(
      houseInput({
        sourceCode: 'rumah123',
        title: 'Rumah 2 kamar dekat stasiun Kelapa Gading',
        url: 'https://www.rumah123.com/properti/rumah-2-kamar',
      }),
    );

    await engine.runMonitoring('MANUAL');
    await engine.runMonitoring('MANUAL');

    const duplicates = (await notifications.list()).filter(
      (item) => item.type === 'POSSIBLE_DUPLICATE',
    );
    expect(duplicates).toHaveLength(1);
    expect(duplicates[0]?.listingId).not.toBeNull();
    expect(duplicates[0]?.relatedListingId).not.toBeNull();
    expect(duplicates[0]?.message).toMatch(
      /\((olx|rumah123)\) mungkin sama dengan .* \((olx|rumah123)\)/,
    );
  });

  it('keeps other sources running when one source fails', async () => {
    await listings.create(houseInput());
    await listings.create(
      houseInput({
        sourceCode: 'rumah123',
        title: 'Rumah lain di Kelapa Gading',
        url: 'https://www.rumah123.com/properti/rumah-lain',
      }),
    );

    const internal = engine as unknown as InternalProcessSource;
    const original = internal.processSource.bind(engine);
    jest
      .spyOn(internal, 'processSource')
      .mockImplementation(async (tx, source) => {
        if ((source as { code: string }).code === 'olx') {
          throw new Error('simulasi kegagalan sumber');
        }
        return original(tx, source);
      });

    const run = await engine.runMonitoring('MANUAL');
    expect(run.status).toBe('PARTIAL');
    expect(run.errors).toEqual([expect.objectContaining({ source: 'olx' })]);

    const items = await notifications.list();
    expect(items.map((item) => item.type)).toEqual(
      expect.arrayContaining(['SOURCE_ERROR', 'LISTING_FOUND']),
    );
    expect(items.map((item) => item.type)).not.toContain(
      'MONITORING_SUCCEEDED',
    );
  });

  it('rejects a second run while one is in progress', async () => {
    const first = engine.runMonitoring('MANUAL');

    await expect(engine.runMonitoring('MANUAL')).rejects.toBeInstanceOf(
      ConflictException,
    );
    await first;
  });

  it('registers the daily job at 06:00 Jakarta time', () => {
    const job = moduleRef.get(SchedulerRegistry).getCronJob('daily-monitoring');
    const next = job.nextDate();

    expect(next.zoneName).toBe('Asia/Jakarta');
    expect(next.hour).toBe(6);
    expect(next.minute).toBe(0);
  });

  it('lists recent runs newest first', async () => {
    await engine.runMonitoring('MANUAL');
    await engine.runMonitoring('SCHEDULED');

    const runs = await engine.listRuns(20);
    expect(runs.map((run) => run.trigger)).toEqual(['SCHEDULED', 'MANUAL']);
  });

  it('marks a notification read and back to unread', async () => {
    await engine.runMonitoring('MANUAL');
    const [target] = await notifications.list();
    if (!target) {
      throw new Error('Tidak ada notifikasi dari run monitoring.');
    }

    const read = await notifications.setRead(target.id, true);
    expect(read.readAt).not.toBeNull();

    const unread = await notifications.setRead(target.id, false);
    expect(unread.readAt).toBeNull();
  });
});
