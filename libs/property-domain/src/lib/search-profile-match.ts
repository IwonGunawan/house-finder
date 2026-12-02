import type { RentPeriod } from '@phf/shared-types';
import { distanceKm } from './coordinates.js';
import { convertRentPeriod } from './listing-price.js';

export interface ProfileMatchListing {
  sourceCode: string;
  title: string | null;
  description: string | null;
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

export interface ProfileMatchCriteria {
  sourceCodes: string[];
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
  priceMin: number | null;
  priceMax: number | null;
  rentPeriod: RentPeriod;
  bedroomsMin: number | null;
  bathroomsMin: number | null;
  landAreaMin: number | null;
  buildingAreaMin: number | null;
  includeKeywords: string[];
  excludeKeywords: string[];
}

/**
 * Whether an active profile covers a listing. Rules for missing data:
 * - An empty `sourceCodes` means every source.
 * - Radius needs listing coordinates; a listing without them does not match.
 * - Any other field that is null on the listing does not exclude it, because
 *   absence of data is not evidence of a mismatch.
 * - Price is compared in the profile's rent period.
 * - `furnished` is not evaluated yet: listings have no such field.
 */
export function matchesSearchProfile(
  listing: ProfileMatchListing,
  profile: ProfileMatchCriteria,
): boolean {
  if (
    profile.sourceCodes.length > 0 &&
    !profile.sourceCodes.includes(listing.sourceCode)
  ) {
    return false;
  }

  if (
    profile.latitude !== null &&
    profile.longitude !== null &&
    profile.radiusKm !== null
  ) {
    if (listing.latitude === null || listing.longitude === null) {
      return false;
    }
    const distance = distanceKm(
      { latitude: profile.latitude, longitude: profile.longitude },
      { latitude: listing.latitude, longitude: listing.longitude },
    );
    if (distance > profile.radiusKm) {
      return false;
    }
  }

  if (!matchesPrice(listing, profile)) {
    return false;
  }

  if (
    isBelow(listing.bedrooms, profile.bedroomsMin) ||
    isBelow(listing.bathrooms, profile.bathroomsMin) ||
    isBelow(listing.landArea, profile.landAreaMin) ||
    isBelow(listing.buildingArea, profile.buildingAreaMin)
  ) {
    return false;
  }

  return matchesKeywords(listing, profile);
}

export function matchesAnySearchProfile(
  listing: ProfileMatchListing,
  profiles: ProfileMatchCriteria[],
): boolean {
  return profiles.some((profile) => matchesSearchProfile(listing, profile));
}

function matchesPrice(
  listing: ProfileMatchListing,
  profile: ProfileMatchCriteria,
): boolean {
  if (listing.price === null || listing.rentPeriod === null) {
    return true;
  }
  const amount = convertRentPeriod(
    listing.price,
    listing.rentPeriod,
    profile.rentPeriod,
  );
  if (profile.priceMin !== null && amount < profile.priceMin) {
    return false;
  }
  return profile.priceMax === null || amount <= profile.priceMax;
}

function isBelow(value: number | null, minimum: number | null): boolean {
  return value !== null && minimum !== null && value < minimum;
}

/**
 * Keywords are case-insensitive substrings of title, description and location.
 * At least one include keyword must appear when any are set; any exclude
 * keyword rules the listing out. Listings without text are not excluded by
 * include keywords.
 */
function matchesKeywords(
  listing: ProfileMatchListing,
  profile: ProfileMatchCriteria,
): boolean {
  const text = [listing.title, listing.description, listing.locationName]
    .filter((value): value is string => value !== null)
    .join(' ')
    .toLowerCase();

  if (
    profile.excludeKeywords.some((keyword) =>
      text.includes(keyword.toLowerCase()),
    )
  ) {
    return false;
  }

  if (profile.includeKeywords.length === 0 || text.trim() === '') {
    return true;
  }
  return profile.includeKeywords.some((keyword) =>
    text.includes(keyword.toLowerCase()),
  );
}
