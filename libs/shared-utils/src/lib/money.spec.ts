import { formatIdr, formatPriceRange, rentPeriodLabel } from './money.js';

describe('formatIdr', () => {
  it('formats rupiah with dot thousands separators', () => {
    expect(formatIdr(2_500_000)).toBe('Rp 2.500.000');
  });

  it('formats zero', () => {
    expect(formatIdr(0)).toBe('Rp 0');
  });
});

describe('rentPeriodLabel', () => {
  it('labels monthly and yearly periods', () => {
    expect(rentPeriodLabel('MONTHLY')).toBe('per bulan');
    expect(rentPeriodLabel('YEARLY')).toBe('per tahun');
  });
});

describe('formatPriceRange', () => {
  it('describes an unbounded range', () => {
    expect(formatPriceRange(null, null, 'MONTHLY')).toBe(
      'Harga tidak dibatasi',
    );
  });

  it('describes a closed range with the period', () => {
    expect(formatPriceRange(5_000_000, 15_000_000, 'MONTHLY')).toBe(
      'Rp 5.000.000 - Rp 15.000.000 per bulan',
    );
  });

  it('describes a lower bound only', () => {
    expect(formatPriceRange(3_000_000, null, 'YEARLY')).toBe(
      '>= Rp 3.000.000 per tahun',
    );
  });

  it('describes an upper bound only', () => {
    expect(formatPriceRange(null, 8_000_000, 'MONTHLY')).toBe(
      '<= Rp 8.000.000 per bulan',
    );
  });
});
