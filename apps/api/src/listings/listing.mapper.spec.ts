import {
  toFavorite,
  toListing,
  toPriceHistoryEntry,
} from './listing.mapper.js';
import type { ListingRow } from './listing.mapper.js';

const date = new Date('2026-12-01T10:00:00.000Z');

function row(overrides: Partial<ListingRow> = {}): ListingRow {
  return {
    id: 'clx0000000000000000000001',
    sourceId: 'src_olx',
    externalId: null,
    url: 'https://example.com/listing',
    urlNormalized: 'https://example.com/listing',
    title: 'Rumah',
    description: null,
    price: 5_000_000,
    rentPeriod: 'MONTHLY',
    locationName: 'Jakarta',
    latitude: null,
    longitude: null,
    bedrooms: null,
    bathrooms: null,
    landArea: null,
    buildingArea: null,
    listedAt: null,
    firstSeenAt: date,
    lastVerifiedAt: null,
    status: null,
    createdAt: date,
    updatedAt: date,
    source: {
      id: 'src_olx',
      code: 'olx',
      name: 'OLX',
      integrationStatus: 'PENDING_REVIEW',
      createdAt: date,
      updatedAt: date,
    },
    favorite: null,
    ...overrides,
  } as ListingRow;
}

describe('toListing', () => {
  it('serializes dates and keeps unknown values null', () => {
    const listing = toListing(row());

    expect(listing.firstSeenAt).toBe('2026-12-01T10:00:00.000Z');
    expect(listing.listedAt).toBeNull();
    expect(listing.status).toBeNull();
    expect(listing.favorite).toBeNull();
  });

  it('maps a favorite row', () => {
    const listing = toListing(
      row({
        favorite: {
          id: 'fav1',
          listingId: 'clx0000000000000000000001',
          note: 'Hubungi pemilik',
          shortlistStatus: 'CONTACTED',
          createdAt: date,
          updatedAt: date,
        },
      }),
    );

    expect(listing.favorite).toMatchObject({
      note: 'Hubungi pemilik',
      shortlistStatus: 'CONTACTED',
    });
    expect(listing.favorite?.createdAt).toBe('2026-12-01T10:00:00.000Z');
  });
});

describe('toFavorite', () => {
  it('serializes a favorite without exposing relation objects', () => {
    expect(
      toFavorite({
        id: 'fav1',
        listingId: 'listing1',
        note: null,
        shortlistStatus: 'NEW',
        createdAt: date,
        updatedAt: date,
      }),
    ).toEqual({
      id: 'fav1',
      listingId: 'listing1',
      note: null,
      shortlistStatus: 'NEW',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
  });
});

describe('toListing classification', () => {
  it('derives the dashboard categories at read time', () => {
    const now = new Date('2026-12-10T10:00:00.000Z');
    const listing = toListing(
      row({
        listedAt: new Date('2026-12-08T10:00:00.000Z'),
        firstSeenAt: new Date('2026-12-10T09:00:00.000Z'),
      }),
      now,
    );

    expect(listing.classification).toEqual({
      age: 'NEW',
      newlyDiscovered: true,
      verification: null,
      needsVerification: true,
    });
  });
});

describe('toPriceHistoryEntry', () => {
  it('serializes a history row with its previous state', () => {
    expect(
      toPriceHistoryEntry({
        id: 'ph1',
        listingId: 'listing1',
        price: 3_000_000,
        rentPeriod: 'MONTHLY',
        changeType: 'DECREASE',
        previousPrice: 3_500_000,
        previousRentPeriod: 'MONTHLY',
        observedAt: date,
      }),
    ).toEqual({
      id: 'ph1',
      listingId: 'listing1',
      price: 3_000_000,
      rentPeriod: 'MONTHLY',
      changeType: 'DECREASE',
      previousPrice: 3_500_000,
      previousRentPeriod: 'MONTHLY',
      observedAt: '2026-12-01T10:00:00.000Z',
    });
  });
});
