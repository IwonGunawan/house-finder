import {
  listingListSchema,
  listingSchema,
  searchProfileListSchema,
  searchProfileSchema,
  sourceListSchema,
  type Listing,
  type SearchProfile,
  type Source,
} from '@phf/shared-types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API request failed with status ${status}`);
  }
}

/**
 * Server components and server actions run inside the Next.js server, so they
 * need the API's internal URL. Browser code uses relative `/api/*` instead
 * (dev rewrite, or Nginx in Docker).
 */
export function apiBaseUrl(): string {
  return process.env.API_URL ?? 'http://localhost:3101';
}

async function apiGet<T>(
  path: string,
  schema: { parse: (value: unknown) => T },
): Promise<T> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      await response.text().catch(() => null),
    );
  }
  return schema.parse(await response.json());
}

export function getSearchProfiles(): Promise<SearchProfile[]> {
  return apiGet('/api/search-profiles', searchProfileListSchema);
}

export function getSearchProfile(id: string): Promise<SearchProfile> {
  return apiGet(`/api/search-profiles/${id}`, searchProfileSchema);
}

export function getSources(): Promise<Source[]> {
  return apiGet('/api/sources', sourceListSchema);
}

export function getListings(): Promise<Listing[]> {
  return apiGet('/api/listings', listingListSchema);
}

export function getListing(id: string): Promise<Listing> {
  return apiGet(`/api/listings/${encodeURIComponent(id)}`, listingSchema);
}
