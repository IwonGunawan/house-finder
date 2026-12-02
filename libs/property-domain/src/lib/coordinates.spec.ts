import { validateCoordinatePair } from './coordinates.js';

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
