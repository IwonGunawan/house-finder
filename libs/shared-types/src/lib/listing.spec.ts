import {
  favoriteUpsertSchema,
  listingCreateSchema,
  listingImportInputSchema,
  listingUpdateSchema,
} from './listing.js';

describe('listingCreateSchema', () => {
  it('requires a source but allows missing metadata', () => {
    expect(listingCreateSchema.safeParse({}).success).toBe(false);
    expect(listingCreateSchema.safeParse({ sourceCode: 'olx' }).success).toBe(
      true,
    );
  });

  it('accepts null for unknown values', () => {
    const parsed = listingCreateSchema.parse({
      sourceCode: 'olx',
      title: null,
      price: null,
      rentPeriod: null,
      latitude: null,
      longitude: null,
      listedAt: null,
      status: null,
    });

    expect(parsed.title).toBeNull();
    expect(parsed.status).toBeNull();
  });

  it('rejects non-http URLs and prices beyond the database range', () => {
    expect(
      listingCreateSchema.safeParse({
        sourceCode: 'olx',
        url: 'ftp://example.com/listing',
      }).success,
    ).toBe(false);
    expect(
      listingCreateSchema.safeParse({
        sourceCode: 'olx',
        price: 2_000_000_001,
      }).success,
    ).toBe(false);
  });
});

describe('listingUpdateSchema', () => {
  it('accepts an empty patch and nullable fields', () => {
    expect(listingUpdateSchema.safeParse({}).success).toBe(true);
    expect(listingUpdateSchema.parse({ price: null })).toEqual({ price: null });
  });
});

describe('favoriteUpsertSchema', () => {
  it('accepts an empty body and a valid shortlist status', () => {
    expect(favoriteUpsertSchema.safeParse({}).success).toBe(true);
    expect(
      favoriteUpsertSchema.safeParse({ shortlistStatus: 'SURVEY_SCHEDULED' })
        .success,
    ).toBe(true);
  });

  it('rejects an unknown shortlist status', () => {
    expect(
      favoriteUpsertSchema.safeParse({ shortlistStatus: 'MAYBE' }).success,
    ).toBe(false);
  });
});

describe('listingImportInputSchema', () => {
  it('rejects an empty CSV and accepts normal text', () => {
    expect(listingImportInputSchema.safeParse({ csv: '' }).success).toBe(false);
    expect(
      listingImportInputSchema.safeParse({ csv: 'source,title\nolx,Rumah' })
        .success,
    ).toBe(true);
  });
});
