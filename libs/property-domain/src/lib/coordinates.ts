import type { ApiIssue } from '@phf/shared-types';

export interface CoordinatePair {
  latitude: number | null;
  longitude: number | null;
}

/** A coordinate is only useful as a pair; one without the other is an error. */
export function validateCoordinatePair({
  latitude,
  longitude,
}: CoordinatePair): ApiIssue[] {
  if ((latitude !== null) !== (longitude !== null)) {
    return [
      {
        path: 'latitude',
        message: 'Latitude dan longitude harus diisi bersama.',
      },
    ];
  }
  return [];
}
