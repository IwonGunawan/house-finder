import { convertRentPeriod, detectPriceChange } from './listing-price.js';

describe('convertRentPeriod', () => {
  it('returns the same amount for the same period', () => {
    expect(convertRentPeriod(3_000_000, 'MONTHLY', 'MONTHLY')).toBe(3_000_000);
  });

  it('converts yearly to monthly by dividing by 12', () => {
    expect(convertRentPeriod(36_000_000, 'YEARLY', 'MONTHLY')).toBe(3_000_000);
  });

  it('converts monthly to yearly by multiplying by 12', () => {
    expect(convertRentPeriod(3_000_000, 'MONTHLY', 'YEARLY')).toBe(36_000_000);
  });
});

describe('detectPriceChange', () => {
  const monthly = (price: number | null) => ({
    price,
    rentPeriod: price === null ? null : ('MONTHLY' as const),
  });

  it('records the first known price as INITIAL', () => {
    expect(detectPriceChange(null, monthly(3_000_000))).toBe('INITIAL');
    expect(detectPriceChange(null, monthly(null))).toBeNull();
  });

  it('detects a decrease and an increase on the same period', () => {
    expect(detectPriceChange(monthly(3_000_000), monthly(2_500_000))).toBe(
      'DECREASE',
    );
    expect(detectPriceChange(monthly(3_000_000), monthly(3_500_000))).toBe(
      'INCREASE',
    );
  });

  it('returns null when price and period are unchanged', () => {
    expect(
      detectPriceChange(monthly(3_000_000), monthly(3_000_000)),
    ).toBeNull();
  });

  it('does not compare amounts across a period change', () => {
    expect(
      detectPriceChange(
        { price: 3_000_000, rentPeriod: 'MONTHLY' },
        { price: 36_000_000, rentPeriod: 'YEARLY' },
      ),
    ).toBe('PERIOD_CHANGE');
  });

  it('reports a price that disappears or reappears', () => {
    expect(detectPriceChange(monthly(3_000_000), monthly(null))).toBe(
      'UNAVAILABLE',
    );
    expect(detectPriceChange(monthly(null), monthly(3_000_000))).toBe(
      'AVAILABLE',
    );
    expect(detectPriceChange(monthly(null), monthly(null))).toBeNull();
  });
});
