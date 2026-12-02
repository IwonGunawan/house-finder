import type {
  ProfileMatchCriteria,
  ProfileMatchListing,
} from './search-profile-match.js';
import {
  matchesAnySearchProfile,
  matchesSearchProfile,
} from './search-profile-match.js';

const KELAPA_GADING = { latitude: -6.1575, longitude: 106.9064 };

function listing(
  overrides: Partial<ProfileMatchListing> = {},
): ProfileMatchListing {
  return {
    sourceCode: 'olx',
    title: 'Rumah 2 kamar dekat stasiun',
    description: null,
    locationName: 'Kelapa Gading',
    latitude: KELAPA_GADING.latitude,
    longitude: KELAPA_GADING.longitude,
    price: 3_000_000,
    rentPeriod: 'MONTHLY',
    bedrooms: 2,
    bathrooms: 1,
    landArea: 60,
    buildingArea: 45,
    ...overrides,
  };
}

function profile(
  overrides: Partial<ProfileMatchCriteria> = {},
): ProfileMatchCriteria {
  return {
    sourceCodes: [],
    latitude: null,
    longitude: null,
    radiusKm: null,
    priceMin: null,
    priceMax: null,
    rentPeriod: 'MONTHLY',
    bedroomsMin: null,
    bathroomsMin: null,
    landAreaMin: null,
    buildingAreaMin: null,
    includeKeywords: [],
    excludeKeywords: [],
    ...overrides,
  };
}

describe('matchesSearchProfile', () => {
  it('matches a listing when the profile sets no constraints', () => {
    expect(matchesSearchProfile(listing(), profile())).toBe(true);
  });

  it('filters by source only when the profile lists sources', () => {
    expect(
      matchesSearchProfile(listing(), profile({ sourceCodes: ['rumah123'] })),
    ).toBe(false);
    expect(
      matchesSearchProfile(listing(), profile({ sourceCodes: ['olx'] })),
    ).toBe(true);
  });

  it('applies the radius to listing coordinates', () => {
    const near = profile({ ...KELAPA_GADING, radiusKm: 2 });
    expect(matchesSearchProfile(listing(), near)).toBe(true);

    const far = listing({ latitude: -6.2088, longitude: 106.8456 });
    expect(matchesSearchProfile(far, near)).toBe(false);
  });

  it('does not match a radius search when the listing has no coordinates', () => {
    expect(
      matchesSearchProfile(
        listing({ latitude: null, longitude: null }),
        profile({ ...KELAPA_GADING, radiusKm: 5 }),
      ),
    ).toBe(false);
  });

  it('compares price in the profile period', () => {
    const yearly = listing({ price: 36_000_000, rentPeriod: 'YEARLY' });
    expect(matchesSearchProfile(yearly, profile({ priceMax: 3_000_000 }))).toBe(
      true,
    );
    expect(matchesSearchProfile(yearly, profile({ priceMax: 2_999_999 }))).toBe(
      false,
    );
    expect(
      matchesSearchProfile(
        listing(),
        profile({ rentPeriod: 'YEARLY', priceMin: 40_000_000 }),
      ),
    ).toBe(false);
  });

  it('does not exclude a listing whose price or period is unknown', () => {
    expect(
      matchesSearchProfile(
        listing({ price: null, rentPeriod: null }),
        profile({ priceMin: 1, priceMax: 2 }),
      ),
    ).toBe(true);
    expect(
      matchesSearchProfile(
        listing({ rentPeriod: null }),
        profile({ priceMax: 1 }),
      ),
    ).toBe(true);
  });

  it('excludes known spec shortfalls but not unknown specs', () => {
    expect(matchesSearchProfile(listing(), profile({ bedroomsMin: 3 }))).toBe(
      false,
    );
    expect(
      matchesSearchProfile(
        listing({ bedrooms: null }),
        profile({ bedroomsMin: 3 }),
      ),
    ).toBe(true);
    expect(
      matchesSearchProfile(listing(), profile({ buildingAreaMin: 45 })),
    ).toBe(true);
  });

  it('applies include and exclude keywords case-insensitively', () => {
    expect(
      matchesSearchProfile(
        listing(),
        profile({ includeKeywords: ['STASIUN', 'carport'] }),
      ),
    ).toBe(true);
    expect(
      matchesSearchProfile(listing(), profile({ includeKeywords: ['kolam'] })),
    ).toBe(false);
    expect(
      matchesSearchProfile(
        listing(),
        profile({ excludeKeywords: ['stasiun'] }),
      ),
    ).toBe(false);
  });

  it('keeps listings without text when include keywords are set', () => {
    expect(
      matchesSearchProfile(
        listing({ title: null, locationName: null, description: null }),
        profile({ includeKeywords: ['kolam'] }),
      ),
    ).toBe(true);
  });
});

describe('matchesAnySearchProfile', () => {
  it('is true when at least one profile matches', () => {
    expect(
      matchesAnySearchProfile(listing(), [
        profile({ bedroomsMin: 5 }),
        profile(),
      ]),
    ).toBe(true);
    expect(matchesAnySearchProfile(listing(), [])).toBe(false);
  });
});
