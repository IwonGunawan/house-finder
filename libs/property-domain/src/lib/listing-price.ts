import type { PriceChangeType, RentPeriod } from '@phf/shared-types';

export interface PriceState {
  price: number | null;
  rentPeriod: RentPeriod | null;
}

const MONTHS_PER_YEAR = 12;

/**
 * Converts an amount between rent periods so prices are only compared in the
 * same unit. Yearly to monthly divides by 12; monthly to yearly multiplies.
 */
export function convertRentPeriod(
  amount: number,
  from: RentPeriod,
  to: RentPeriod,
): number {
  if (from === to) {
    return amount;
  }
  return from === 'YEARLY'
    ? amount / MONTHS_PER_YEAR
    : amount * MONTHS_PER_YEAR;
}

/**
 * Classifies a price change between two states. `before` is null when the
 * listing is first recorded. A change of rent period is reported as
 * PERIOD_CHANGE without a direction, because the amounts are in different units.
 * Returns null when nothing price-related changed.
 */
export function detectPriceChange(
  before: PriceState | null,
  after: PriceState,
): PriceChangeType | null {
  if (before === null) {
    return after.price === null ? null : 'INITIAL';
  }
  if (before.price === null && after.price === null) {
    return null;
  }
  if (before.price === null) {
    return 'AVAILABLE';
  }
  if (after.price === null) {
    return 'UNAVAILABLE';
  }
  if (before.rentPeriod !== after.rentPeriod) {
    return 'PERIOD_CHANGE';
  }
  if (before.price === after.price) {
    return null;
  }
  return after.price < before.price ? 'DECREASE' : 'INCREASE';
}
