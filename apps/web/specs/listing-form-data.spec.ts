import type { Listing } from '@phf/shared-types';
import {
  formDataToListingInput,
  validateListingForm,
} from '../src/lib/listing-form';

function buildFormData(values: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.append(key, value);
  }
  return formData;
}

const listing: Listing = {
  id: 'clx0000000000000000000001',
  source: {
    id: 'src_olx',
    code: 'olx',
    name: 'OLX',
    integrationStatus: 'MANUAL_ONLY',
  },
  externalId: null,
  url: 'https://example.com/rumah',
  title: 'Rumah',
  description: null,
  price: 5_000_000,
  rentPeriod: 'MONTHLY',
  locationName: null,
  latitude: null,
  longitude: null,
  bedrooms: null,
  bathrooms: null,
  landArea: null,
  buildingArea: null,
  listedAt: null,
  firstSeenAt: '2026-12-01T00:00:00.000Z',
  lastVerifiedAt: null,
  status: null,
  favorite: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('formDataToListingInput', () => {
  it('maps blank inputs to null and keeps known values', () => {
    const input = formDataToListingInput(
      buildFormData({
        sourceCode: 'olx',
        title: '  Rumah  ',
        url: ' https://example.com/1 ',
        price: '5000000',
        latitude: '-6.2',
        longitude: '106.8',
        rentPeriod: 'YEARLY',
        listedAt: '2026-11-30',
        status: 'ACTIVE',
      }),
    );

    expect(input).toMatchObject({
      sourceCode: 'olx',
      title: 'Rumah',
      url: 'https://example.com/1',
      price: 5_000_000,
      latitude: -6.2,
      longitude: 106.8,
      rentPeriod: 'YEARLY',
      listedAt: '2026-11-30T00:00:00.000Z',
      status: 'ACTIVE',
      bedrooms: null,
      externalId: null,
    });
  });

  it('ignores unknown select values instead of guessing', () => {
    const input = formDataToListingInput(
      buildFormData({
        sourceCode: 'olx',
        status: 'SEWA',
        rentPeriod: 'WEEKLY',
      }),
    );

    expect(input.status).toBeNull();
    expect(input.rentPeriod).toBeNull();
  });
});

describe('validateListingForm', () => {
  it('accepts a create payload with only a source and URL', () => {
    const result = validateListingForm(
      'create',
      formDataToListingInput(
        buildFormData({
          sourceCode: 'olx',
          url: 'https://example.com/rumah',
        }),
      ),
    );

    expect(result.issues).toEqual([]);
    expect(result.input).toBeDefined();
  });

  it('requires a title or URL', () => {
    const result = validateListingForm(
      'create',
      formDataToListingInput(buildFormData({ sourceCode: 'olx' })),
    );

    expect(result.input).toBeUndefined();
    expect(result.issues).toContainEqual({
      path: 'title',
      message: 'Isi minimal judul atau URL listing.',
    });
  });

  it('rejects a half-filled coordinate pair', () => {
    const result = validateListingForm(
      'create',
      formDataToListingInput(
        buildFormData({
          sourceCode: 'olx',
          title: 'Rumah',
          latitude: '-6.2',
        }),
      ),
    );

    expect(result.issues.map((issue) => issue.path)).toContain('latitude');
  });

  it('judges omitted edit fields against the stored listing', () => {
    const result = validateListingForm('edit', { sourceCode: 'olx' }, listing);

    expect(result.issues).toEqual([]);
    expect(result.input).toBeDefined();
  });

  it('rejects clearing both identity fields on edit', () => {
    const result = validateListingForm(
      'edit',
      { sourceCode: 'olx', title: null, url: null },
      listing,
    );

    expect(result.input).toBeUndefined();
    expect(result.issues.map((issue) => issue.path)).toContain('title');
  });
});
