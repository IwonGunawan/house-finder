import type { RentPeriod } from '@phf/shared-types';
import { formatIdr, rentPeriodLabel } from '@phf/shared-utils';

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatListingPrice(
  price: number | null,
  period: RentPeriod | null,
): string {
  if (price === null) {
    return 'Harga belum diisi';
  }
  return period === null
    ? formatIdr(price)
    : `${formatIdr(price)} ${rentPeriodLabel(period)}`;
}

export function formatDate(value: string | null): string {
  if (value === null) {
    return 'Belum diisi';
  }
  return dateFormatter.format(new Date(value));
}

export function formatCoordinates(
  latitude: number | null,
  longitude: number | null,
): string {
  if (latitude === null || longitude === null) {
    return 'Belum diisi';
  }
  return `${latitude}, ${longitude}`;
}

/** Host of a stored listing URL, for compact display. Never fetches the URL. */
export function urlHost(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  try {
    return new URL(value).host.replace(/^www\./, '');
  } catch {
    return null;
  }
}
