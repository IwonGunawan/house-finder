import { validateListingCombination } from './listing-combination.js';

const base = {
  title: null,
  url: null,
  latitude: null,
  longitude: null,
};

describe('validateListingCombination', () => {
  it('accepts a listing identified by URL only', () => {
    expect(
      validateListingCombination({ ...base, url: 'https://example.com/1' }),
    ).toEqual([]);
  });

  it('accepts a listing identified by title only', () => {
    expect(validateListingCombination({ ...base, title: 'Rumah' })).toEqual([]);
  });

  it('requires a title or URL', () => {
    expect(validateListingCombination(base)).toContainEqual({
      path: 'title',
      message: 'Isi minimal judul atau URL listing.',
    });
  });

  it('requires coordinates as a pair', () => {
    expect(
      validateListingCombination({ ...base, title: 'Rumah', latitude: -6.2 }),
    ).toContainEqual({
      path: 'latitude',
      message: 'Latitude dan longitude harus diisi bersama.',
    });
  });
});
