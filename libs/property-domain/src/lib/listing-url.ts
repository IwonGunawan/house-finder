const TRACKING_PARAMETERS = new Set([
  'fbclid',
  'gclid',
  'msclkid',
  'igshid',
  'mc_cid',
  'mc_eid',
]);

/**
 * Normalizes a listing URL for high-confidence duplicate detection only:
 * lowercases the host, drops the fragment and known tracking parameters, sorts
 * query parameters, and removes trailing slashes from the path. It never
 * fetches the URL.
 */
export function normalizeListingUrl(value: string): string {
  const url = new URL(value.trim());
  url.hash = '';

  if (url.pathname.length > 1) {
    url.pathname = url.pathname.replace(/\/+$/, '');
  }

  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith('utm_') || TRACKING_PARAMETERS.has(key)) {
      url.searchParams.delete(key);
    }
  }
  url.searchParams.sort();

  return url.toString();
}
