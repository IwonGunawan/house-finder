import { validateSearchProfileCombination } from './search-profile-combination.js';

const base = {
  latitude: null,
  longitude: null,
  radiusKm: null,
  priceMin: null,
  priceMax: null,
};

describe('validateSearchProfileCombination', () => {
  it('accepts an empty combination', () => {
    expect(validateSearchProfileCombination(base)).toEqual([]);
  });

  it('accepts a located profile with a radius and a price range', () => {
    const issues = validateSearchProfileCombination({
      ...base,
      latitude: -6.24,
      longitude: 106.8,
      radiusKm: 5,
      priceMin: 5_000_000,
      priceMax: 15_000_000,
    });

    expect(issues).toEqual([]);
  });

  it('rejects a radius without a center', () => {
    const issues = validateSearchProfileCombination({ ...base, radiusKm: 5 });

    expect(issues).toContainEqual({
      path: 'radiusKm',
      message: 'Radius membutuhkan latitude dan longitude.',
    });
  });

  it('rejects a half-filled coordinate pair', () => {
    const issues = validateSearchProfileCombination({
      ...base,
      latitude: -6.24,
    });

    expect(issues).toContainEqual({
      path: 'latitude',
      message: 'Latitude dan longitude harus diisi bersama.',
    });
  });

  it('rejects a reversed price range', () => {
    const issues = validateSearchProfileCombination({
      ...base,
      priceMin: 10_000_000,
      priceMax: 5_000_000,
    });

    expect(issues).toContainEqual({
      path: 'priceMax',
      message: 'Harga maksimum tidak boleh lebih kecil dari harga minimum.',
    });
  });

  it('accepts equal minimum and maximum prices', () => {
    const issues = validateSearchProfileCombination({
      ...base,
      priceMin: 7_000_000,
      priceMax: 7_000_000,
    });

    expect(issues).toEqual([]);
  });
});
