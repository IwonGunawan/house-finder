import type {
  ListingAge,
  ListingClassification,
  ListingStatus,
  ObservationResult,
} from '@phf/shared-types';

export const NEW_LISTING_MAX_DAYS = 7;
export const RECENT_LISTING_MAX_DAYS = 30;
export const NEWLY_DISCOVERED_HOURS = 24;
export const VERIFICATION_MAX_AGE_DAYS = 7;

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export interface ClassificationInput {
  listedAt: Date | null;
  firstSeenAt: Date;
  lastVerifiedAt: Date | null;
  status: ListingStatus | null;
}

const RESULT_TO_STATUS: Record<ObservationResult, ListingStatus> = {
  FOUND: 'ACTIVE',
  NOT_FOUND: 'NOT_DETECTED',
  REMOVED: 'REMOVED',
  EXPIRED: 'EXPIRED',
};

export function observationResultToStatus(
  result: ObservationResult,
): ListingStatus {
  return RESULT_TO_STATUS[result];
}

/**
 * Age comes from the publication date (whole days). Without a publication
 * date the age is UNKNOWN_AGE; first-seen time is never used as a stand-in.
 */
export function listingAge(listedAt: Date | null, now: Date): ListingAge {
  if (listedAt === null) {
    return 'UNKNOWN_AGE';
  }
  const days = Math.max(
    0,
    Math.floor((now.getTime() - listedAt.getTime()) / DAY_MS),
  );
  if (days <= NEW_LISTING_MAX_DAYS) {
    return 'NEW';
  }
  if (days <= RECENT_LISTING_MAX_DAYS) {
    return 'RECENT';
  }
  return 'OLD';
}

/**
 * Derives the dashboard categories from stored data. A listing that is no
 * longer found is NOT_DETECTED, never treated as rented. REMOVED and EXPIRED
 * are only set when a source or the user says so.
 */
export function classifyListing(
  input: ClassificationInput,
  now: Date,
): ListingClassification {
  const sinceFirstSeen = now.getTime() - input.firstSeenAt.getTime();
  const sinceVerified =
    input.lastVerifiedAt === null
      ? null
      : now.getTime() - input.lastVerifiedAt.getTime();
  const closed = input.status === 'REMOVED' || input.status === 'EXPIRED';

  return {
    age: listingAge(input.listedAt, now),
    newlyDiscovered: sinceFirstSeen <= NEWLY_DISCOVERED_HOURS * HOUR_MS,
    verification: input.status,
    needsVerification:
      !closed &&
      (sinceVerified === null ||
        sinceVerified > VERIFICATION_MAX_AGE_DAYS * DAY_MS),
  };
}
