import {
  classifyListing,
  listingAge,
  observationResultToStatus,
} from './listing-classification.js';

const NOW = new Date('2026-12-10T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

describe('listingAge', () => {
  it('uses whole days with the NEW, RECENT and OLD boundaries', () => {
    expect(listingAge(daysAgo(0), NOW)).toBe('NEW');
    expect(listingAge(daysAgo(7), NOW)).toBe('NEW');
    expect(listingAge(daysAgo(8), NOW)).toBe('RECENT');
    expect(listingAge(daysAgo(30), NOW)).toBe('RECENT');
    expect(listingAge(daysAgo(31), NOW)).toBe('OLD');
  });

  it('returns UNKNOWN_AGE without a publication date', () => {
    expect(listingAge(null, NOW)).toBe('UNKNOWN_AGE');
  });
});

describe('classifyListing', () => {
  it('marks a listing found in the last 24 hours as newly discovered', () => {
    const result = classifyListing(
      {
        listedAt: null,
        firstSeenAt: new Date(NOW.getTime() - 3_600_000),
        lastVerifiedAt: null,
        status: null,
      },
      NOW,
    );
    expect(result.newlyDiscovered).toBe(true);
    expect(result.age).toBe('UNKNOWN_AGE');
  });

  it('does not equate newly discovered with a new publication', () => {
    const result = classifyListing(
      {
        listedAt: daysAgo(60),
        firstSeenAt: NOW,
        lastVerifiedAt: NOW,
        status: 'ACTIVE',
      },
      NOW,
    );
    expect(result).toMatchObject({
      age: 'OLD',
      newlyDiscovered: true,
      verification: 'ACTIVE',
      needsVerification: false,
    });
  });

  it('asks for verification when never verified or verified over 7 days ago', () => {
    const base = {
      listedAt: null,
      firstSeenAt: daysAgo(30),
      status: null,
    };
    expect(
      classifyListing({ ...base, lastVerifiedAt: null }, NOW).needsVerification,
    ).toBe(true);
    expect(
      classifyListing({ ...base, lastVerifiedAt: daysAgo(8) }, NOW)
        .needsVerification,
    ).toBe(true);
    expect(
      classifyListing({ ...base, lastVerifiedAt: daysAgo(7) }, NOW)
        .needsVerification,
    ).toBe(false);
  });

  it('never asks for verification of listings that are removed or expired', () => {
    for (const status of ['REMOVED', 'EXPIRED'] as const) {
      expect(
        classifyListing(
          {
            listedAt: null,
            firstSeenAt: daysAgo(30),
            lastVerifiedAt: null,
            status,
          },
          NOW,
        ).needsVerification,
      ).toBe(false);
    }
  });
});

describe('observationResultToStatus', () => {
  it('maps each observation result to a listing status', () => {
    expect(observationResultToStatus('FOUND')).toBe('ACTIVE');
    expect(observationResultToStatus('NOT_FOUND')).toBe('NOT_DETECTED');
    expect(observationResultToStatus('REMOVED')).toBe('REMOVED');
    expect(observationResultToStatus('EXPIRED')).toBe('EXPIRED');
  });
});
