import { distanceKm, validateCoordinatePair } from './coordinates.js';

describe('validateCoordinatePair', () => {
  it('accepts both values and neither value', () => {
    expect(
      validateCoordinatePair({ latitude: -6.2, longitude: 106.8 }),
    ).toEqual([]);
    expect(validateCoordinatePair({ latitude: null, longitude: null })).toEqual(
      [],
    );
  });

  it('rejects a half-filled pair', () => {
    expect(
      validateCoordinatePair({ latitude: null, longitude: 106.8 }),
    ).toHaveLength(1);
  });
});

describe('distanceKm', () => {
  it('returns zero for the same point', () => {
    expect(
      distanceKm(
        { latitude: -6.2, longitude: 106.8 },
        { latitude: -6.2, longitude: 106.8 },
      ),
    ).toBe(0);
  });

  it('measures roughly 1.1 km for 0.01 degrees of latitude', () => {
    const km = distanceKm(
      { latitude: -6.2, longitude: 106.8 },
      { latitude: -6.21, longitude: 106.8 },
    );
    expect(km).toBeGreaterThan(1.1);
    expect(km).toBeLessThan(1.12);
  });
});
