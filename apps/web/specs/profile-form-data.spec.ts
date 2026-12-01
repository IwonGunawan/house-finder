import {
  formDataToProfileInput,
  validateProfileForm,
} from '../src/lib/profile-form';

function buildFormData(values: Record<string, string | string[]>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      formData.append(key, item);
    }
  }
  return formData;
}

describe('formDataToProfileInput', () => {
  it('maps empty numbers to null and filled numbers to values', () => {
    const input = formDataToProfileInput(
      buildFormData({
        name: '  Rumah Jaksel  ',
        locationName: ' Kebayoran Baru ',
        latitude: '-6.24',
        longitude: '',
        radiusKm: '5',
      }),
    );

    expect(input.name).toBe('Rumah Jaksel');
    expect(input.locationName).toBe('Kebayoran Baru');
    expect(input.latitude).toBe(-6.24);
    expect(input.longitude).toBeNull();
    expect(input.radiusKm).toBe(5);
  });

  it('splits keywords on commas and newlines', () => {
    const input = formDataToProfileInput(
      buildFormData({
        name: 'X',
        locationName: 'Y',
        includeKeywords: 'kolam, garasi\n taman',
        excludeKeywords: '',
      }),
    );

    expect(input.includeKeywords).toEqual(['kolam', 'garasi', 'taman']);
    expect(input.excludeKeywords).toEqual([]);
  });

  it('reads checkboxes and select values', () => {
    const input = formDataToProfileInput(
      buildFormData({
        name: 'X',
        locationName: 'Y',
        rentPeriod: 'YEARLY',
        furnished: 'false',
        isActive: 'on',
        sourceCodes: ['olx', 'rumah123'],
      }),
    );

    expect(input.rentPeriod).toBe('YEARLY');
    expect(input.furnished).toBe(false);
    expect(input.isActive).toBe(true);
    expect(input.sourceCodes).toEqual(['olx', 'rumah123']);
  });
});

describe('validateProfileForm', () => {
  it('accepts a minimal create payload', () => {
    const result = validateProfileForm(
      'create',
      formDataToProfileInput(
        buildFormData({ name: 'Rumah', locationName: 'Bandung' }),
      ),
    );

    expect(result.issues).toEqual([]);
    expect(result.input).toMatchObject({ name: 'Rumah' });
  });

  it('rejects a radius without coordinates', () => {
    const result = validateProfileForm(
      'create',
      formDataToProfileInput(
        buildFormData({
          name: 'Rumah',
          locationName: 'Bandung',
          radiusKm: '5',
        }),
      ),
    );

    expect(result.input).toBeUndefined();
    expect(result.issues).toContainEqual({
      path: 'radiusKm',
      message: 'Radius membutuhkan latitude dan longitude.',
    });
  });

  it('rejects a reversed price range', () => {
    const result = validateProfileForm(
      'create',
      formDataToProfileInput(
        buildFormData({
          name: 'Rumah',
          locationName: 'Bandung',
          priceMin: '15000000',
          priceMax: '5000000',
        }),
      ),
    );

    expect(result.issues.map((issue) => issue.path)).toContain('priceMax');
  });

  it('reports schema issues with field paths', () => {
    const result = validateProfileForm(
      'create',
      formDataToProfileInput(buildFormData({ name: '', locationName: '' })),
    );

    expect(result.issues.map((issue) => issue.path).sort()).toEqual([
      'locationName',
      'name',
    ]);
  });
});
