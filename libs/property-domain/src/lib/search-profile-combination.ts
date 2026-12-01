import type { ApiIssue } from '@phf/shared-types';

/**
 * The parts of a search profile that only make sense together. Used by the API
 * (create and update) and by the web form, so both enforce the same rules.
 */
export interface SearchProfileCombination {
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
  priceMin: number | null;
  priceMax: number | null;
}

export function validateSearchProfileCombination(
  combination: SearchProfileCombination,
): ApiIssue[] {
  const issues: ApiIssue[] = [];
  const hasLatitude = combination.latitude !== null;
  const hasLongitude = combination.longitude !== null;

  if (hasLatitude !== hasLongitude) {
    issues.push({
      path: 'latitude',
      message: 'Latitude dan longitude harus diisi bersama.',
    });
  }

  if (combination.radiusKm !== null && !(hasLatitude && hasLongitude)) {
    issues.push({
      path: 'radiusKm',
      message: 'Radius membutuhkan latitude dan longitude.',
    });
  }

  if (
    combination.priceMin !== null &&
    combination.priceMax !== null &&
    combination.priceMin > combination.priceMax
  ) {
    issues.push({
      path: 'priceMax',
      message: 'Harga maksimum tidak boleh lebih kecil dari harga minimum.',
    });
  }

  return issues;
}
