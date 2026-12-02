import type { DescriptiveListingFields } from './listing-changes.js';
import { changedListingFields } from './listing-changes.js';

const base: DescriptiveListingFields = {
  title: 'Rumah',
  description: null,
  locationName: 'Kelapa Gading',
  latitude: -6.15,
  longitude: 106.9,
  bedrooms: 2,
  bathrooms: 1,
  landArea: 60,
  buildingArea: 45,
};

describe('changedListingFields', () => {
  it('returns no labels when nothing changed', () => {
    expect(changedListingFields(base, { ...base })).toEqual([]);
  });

  it('labels each changed field once, even when latitude and longitude both change', () => {
    expect(
      changedListingFields(base, {
        ...base,
        title: 'Rumah baru',
        latitude: -6.2,
        longitude: 106.8,
        bedrooms: 3,
      }),
    ).toEqual(['judul', 'koordinat', 'kamar tidur']);
  });
});
