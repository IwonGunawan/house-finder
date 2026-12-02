import type { DuplicateConfidence, RentPeriod } from '@phf/shared-types';
import { distanceKm } from './coordinates.js';
import { convertRentPeriod } from './listing-price.js';

export interface DuplicateSubject {
  sourceCode: string;
  title: string | null;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  price: number | null;
  rentPeriod: RentPeriod | null;
  bedrooms: number | null;
  bathrooms: number | null;
  landArea: number | null;
  buildingArea: number | null;
}

export interface DuplicateAssessment {
  confidence: DuplicateConfidence | null;
  reasons: string[];
}

export const NEAR_DISTANCE_KM = 0.2;
const TITLE_SIMILARITY_THRESHOLD = 0.5;
const HIGH_SCORE = 7;
const MEDIUM_SCORE = 5;

/**
 * Scores how likely two listings describe the same property. Only a flag: the
 * app never merges listings. Without location evidence (nearby coordinates or
 * the same location name) the result is always null, because matching specs
 * and price alone are too common to mean the same house.
 */
export function assessDuplicate(
  left: DuplicateSubject,
  right: DuplicateSubject,
): DuplicateAssessment {
  const reasons: string[] = [];
  let score = 0;
  let hasLocationEvidence = false;

  if (
    left.latitude !== null &&
    left.longitude !== null &&
    right.latitude !== null &&
    right.longitude !== null
  ) {
    const distance = distanceKm(
      { latitude: left.latitude, longitude: left.longitude },
      { latitude: right.latitude, longitude: right.longitude },
    );
    if (distance <= NEAR_DISTANCE_KM) {
      score += 2;
      hasLocationEvidence = true;
      reasons.push('Koordinat berdekatan (kurang dari 200 m).');
    }
  }

  const leftLocation = tokenKey(left.locationName);
  if (leftLocation !== '' && leftLocation === tokenKey(right.locationName)) {
    score += 1;
    hasLocationEvidence = true;
    reasons.push('Nama lokasi sama.');
  }

  const titleMatch =
    jaccard(tokens(left.title), tokens(right.title)) >=
    TITLE_SIMILARITY_THRESHOLD;
  if (titleMatch) {
    score += 2;
    reasons.push('Judul mirip.');
  }

  if (
    left.price !== null &&
    left.rentPeriod !== null &&
    right.price !== null &&
    right.rentPeriod !== null &&
    Math.abs(
      convertRentPeriod(left.price, left.rentPeriod, 'MONTHLY') -
        convertRentPeriod(right.price, right.rentPeriod, 'MONTHLY'),
    ) < 1
  ) {
    score += 2;
    reasons.push('Harga per bulan sama.');
  }

  const sharedSpecs = [
    ['bedrooms', 'Jumlah kamar tidur sama.'],
    ['bathrooms', 'Jumlah kamar mandi sama.'],
    ['landArea', 'Luas tanah sama.'],
    ['buildingArea', 'Luas bangunan sama.'],
  ] as const;
  for (const [field, reason] of sharedSpecs) {
    const value = left[field];
    if (value !== null && value === right[field]) {
      score += 1;
      reasons.push(reason);
    }
  }

  if (!hasLocationEvidence) {
    return { confidence: null, reasons: [] };
  }
  if (titleMatch && score >= HIGH_SCORE) {
    return { confidence: 'HIGH', reasons };
  }
  if (score >= MEDIUM_SCORE) {
    return { confidence: 'MEDIUM', reasons };
  }
  return { confidence: null, reasons: [] };
}

function tokens(value: string | null): Set<string> {
  if (value === null) {
    return new Set();
  }
  return new Set(
    value
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((token) => token.length >= 2),
  );
}

function tokenKey(value: string | null): string {
  return [...tokens(value)].sort().join(' ');
}

function jaccard(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 || right.size === 0) {
    return 0;
  }
  let shared = 0;
  for (const token of left) {
    if (right.has(token)) {
      shared += 1;
    }
  }
  return shared / (left.size + right.size - shared);
}
