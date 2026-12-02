import type { ApiIssue } from '@phf/shared-types';
import { validateCoordinatePair } from './coordinates.js';

export interface ListingIdentity {
  title: string | null;
  url: string | null;
  latitude: number | null;
  longitude: number | null;
}

/**
 * Cross-field listing rules. A listing must be identifiable (title or URL), and
 * coordinates must come as a pair. Used by the API and the manual form.
 */
export function validateListingCombination(
  identity: ListingIdentity,
): ApiIssue[] {
  const issues: ApiIssue[] = [];

  if (identity.title === null && identity.url === null) {
    issues.push({
      path: 'title',
      message: 'Isi minimal judul atau URL listing.',
    });
  }

  issues.push(
    ...validateCoordinatePair({
      latitude: identity.latitude,
      longitude: identity.longitude,
    }),
  );

  return issues;
}
