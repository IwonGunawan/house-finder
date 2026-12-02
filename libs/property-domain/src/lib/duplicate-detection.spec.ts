import type { DuplicateSubject } from './duplicate-detection.js';
import { assessDuplicate } from './duplicate-detection.js';

function subject(overrides: Partial<DuplicateSubject> = {}): DuplicateSubject {
  return {
    sourceCode: 'olx',
    title: 'Rumah 3 kamar dekat MRT Kebayoran',
    locationName: 'Kebayoran Baru',
    latitude: -6.2415,
    longitude: 106.7982,
    price: 3_000_000,
    rentPeriod: 'MONTHLY',
    bedrooms: 3,
    bathrooms: 2,
    landArea: 90,
    buildingArea: 70,
    ...overrides,
  };
}

describe('assessDuplicate', () => {
  it('flags the same house on two platforms with high confidence', () => {
    const result = assessDuplicate(
      subject(),
      subject({
        sourceCode: 'rumah123',
        title: 'Rumah 3 kamar dekat MRT Kebayoran Baru',
      }),
    );
    expect(result.confidence).toBe('HIGH');
    expect(result.reasons).toEqual(
      expect.arrayContaining(['Judul mirip.', 'Harga per bulan sama.']),
    );
  });

  it('compares price per month across rent periods', () => {
    const result = assessDuplicate(
      subject(),
      subject({
        sourceCode: 'pinhome',
        price: 36_000_000,
        rentPeriod: 'YEARLY',
      }),
    );
    expect(result.reasons).toContain('Harga per bulan sama.');
  });

  it('gives medium confidence when the title differs but location and specs agree', () => {
    const result = assessDuplicate(
      subject(),
      subject({ sourceCode: 'lamudi', title: 'Hunian nyaman' }),
    );
    expect(result.confidence).toBe('MEDIUM');
  });

  it('returns no flag without location evidence, however similar the specs', () => {
    const result = assessDuplicate(
      subject({ latitude: null, longitude: null, locationName: null }),
      subject({
        sourceCode: 'olx',
        latitude: null,
        longitude: null,
        locationName: null,
      }),
    );
    expect(result).toEqual({ confidence: null, reasons: [] });
  });

  it('does not flag clearly different properties', () => {
    const result = assessDuplicate(
      subject(),
      subject({
        sourceCode: 'olx',
        title: 'Kos putri murah',
        latitude: -6.3,
        longitude: 106.9,
        locationName: 'Pasar Minggu',
        price: 900_000,
        bedrooms: 1,
        bathrooms: 1,
        landArea: 20,
        buildingArea: 15,
      }),
    );
    expect(result.confidence).toBeNull();
  });
});
