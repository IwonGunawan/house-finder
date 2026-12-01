import {
  searchProfileCreateSchema,
  searchProfileSchema,
  searchProfileUpdateSchema,
} from './search-profile.js';

const minimal = { name: 'Rumah Jaksel', locationName: 'Kebayoran Baru' };

describe('searchProfileCreateSchema', () => {
  it('accepts a minimal profile', () => {
    const result = searchProfileCreateSchema.safeParse(minimal);

    expect(result.success).toBe(true);
  });

  it('trims keywords and removes duplicates', () => {
    const result = searchProfileCreateSchema.parse({
      ...minimal,
      includeKeywords: [' kolam ', 'kolam', 'garasi'],
    });

    expect(result.includeKeywords).toEqual(['kolam', 'garasi']);
  });

  it('deduplicates source codes', () => {
    const result = searchProfileCreateSchema.parse({
      ...minimal,
      sourceCodes: ['olx', 'olx', 'rumah123'],
    });

    expect(result.sourceCodes).toEqual(['olx', 'rumah123']);
  });

  it('rejects an out-of-range latitude', () => {
    const result = searchProfileCreateSchema.safeParse({
      ...minimal,
      latitude: -95,
    });

    expect(result.success).toBe(false);
  });

  it('rejects a price above the 32-bit safe maximum', () => {
    const result = searchProfileCreateSchema.safeParse({
      ...minimal,
      priceMin: 2_000_000_001,
    });

    expect(result.success).toBe(false);
  });

  it('strips unknown keys instead of failing', () => {
    const result = searchProfileCreateSchema.parse({
      ...minimal,
      id: 'cwhatever123456',
      hacked: true,
    });

    expect(result).not.toHaveProperty('id');
    expect(result).not.toHaveProperty('hacked');
  });
});

describe('searchProfileUpdateSchema', () => {
  it('accepts an empty patch', () => {
    expect(searchProfileUpdateSchema.safeParse({}).success).toBe(true);
  });

  it('does not inject defaults for omitted fields', () => {
    const parsed = searchProfileUpdateSchema.parse({ isActive: false });

    expect(parsed).toEqual({ isActive: false });
  });

  it('accepts null to clear an optional value', () => {
    const parsed = searchProfileUpdateSchema.parse({ latitude: null });

    expect(parsed).toEqual({ latitude: null });
  });
});

describe('searchProfileSchema', () => {
  it('accepts a full response payload', () => {
    const result = searchProfileSchema.safeParse({
      id: 'clx0000000000000000000000',
      ...minimal,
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
      includeKeywords: ['kolam'],
      excludeKeywords: [],
      sources: [
        {
          id: 'src_olx',
          code: 'olx',
          name: 'OLX',
          integrationStatus: 'PENDING_REVIEW',
        },
      ],
      isActive: true,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    expect(result.success).toBe(true);
  });
});
