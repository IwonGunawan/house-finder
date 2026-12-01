import { toSearchProfile, toSource } from './search-profile.mapper';
import type { SearchProfileRow } from './search-profile.mapper';

const source = {
  id: 'src_olx',
  code: 'olx',
  name: 'OLX',
  integrationStatus: 'PENDING_REVIEW' as const,
};

function row(overrides: Partial<SearchProfileRow> = {}): SearchProfileRow {
  const timestamp = new Date('2026-12-01T10:00:00.000Z');
  return {
    id: 'clx0000000000000000000001',
    name: 'Rumah Jaksel',
    locationName: 'Kebayoran Baru',
    latitude: -6.24,
    longitude: 106.8,
    radiusKm: 5,
    priceMin: 5_000_000,
    priceMax: 15_000_000,
    rentPeriod: 'MONTHLY',
    bedroomsMin: 3,
    bathroomsMin: 2,
    landAreaMin: null,
    buildingAreaMin: null,
    furnished: null,
    includeKeywords: ['kolam', 42],
    excludeKeywords: null,
    isActive: true,
    createdAt: timestamp,
    updatedAt: timestamp,
    sources: [
      {
        searchProfileId: 'clx0000000000000000000001',
        sourceId: 'src_olx',
        createdAt: timestamp,
        source,
      },
    ],
    ...overrides,
  } as SearchProfileRow;
}

describe('toSource', () => {
  it('keeps only the public fields', () => {
    expect(toSource(source)).toEqual(source);
  });
});

describe('toSearchProfile', () => {
  it('maps dates to ISO strings and joins sources', () => {
    const profile = toSearchProfile(row());

    expect(profile.createdAt).toBe('2026-12-01T10:00:00.000Z');
    expect(profile.sources).toEqual([source]);
  });

  it('drops non-string JSON keywords instead of crashing', () => {
    expect(toSearchProfile(row()).includeKeywords).toEqual(['kolam']);
  });

  it('falls back to an empty list when keywords are not an array', () => {
    expect(
      toSearchProfile(row({ excludeKeywords: null })).excludeKeywords,
    ).toEqual([]);
  });
});
