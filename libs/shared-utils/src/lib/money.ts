import type { RentPeriod } from '@phf/shared-types';

const idrFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatIdr(amount: number): string {
  return `Rp ${idrFormatter.format(amount)}`;
}

export function rentPeriodLabel(period: RentPeriod): string {
  return period === 'MONTHLY' ? 'per bulan' : 'per tahun';
}

export function formatPriceRange(
  min: number | null,
  max: number | null,
  period: RentPeriod,
): string {
  const suffix = rentPeriodLabel(period);

  if (min === null && max === null) {
    return 'Harga tidak dibatasi';
  }
  if (min !== null && max !== null) {
    return `${formatIdr(min)} - ${formatIdr(max)} ${suffix}`;
  }
  if (min !== null) {
    return `>= ${formatIdr(min)} ${suffix}`;
  }
  return `<= ${formatIdr(max as number)} ${suffix}`;
}
