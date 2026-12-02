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

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance (haversine) in kilometers. Estimate only, not a route. */
export function distanceKm(from: GeoPoint, to: GeoPoint): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(to.latitude - from.latitude);
  const deltaLongitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}
