import {
  favoriteSchema,
  listingImportResultSchema,
  listingSchema,
  type Favorite,
  type FavoriteUpsertInput,
  type Listing,
  type ListingCreateInput,
  type ListingImportResult,
  type ListingUpdateInput,
} from '@phf/shared-types';
import { sendJson } from './api-client';

export async function createListing(
  input: ListingCreateInput,
): Promise<Listing> {
  return listingSchema.parse(await sendJson('/api/listings', 'POST', input));
}

export async function updateListing(
  id: string,
  input: ListingUpdateInput,
): Promise<Listing> {
  return listingSchema.parse(
    await sendJson(`/api/listings/${encodeURIComponent(id)}`, 'PATCH', input),
  );
}

export async function deleteListing(id: string): Promise<void> {
  await sendJson(`/api/listings/${encodeURIComponent(id)}`, 'DELETE');
}

export async function importListings(
  csv: string,
): Promise<ListingImportResult> {
  return listingImportResultSchema.parse(
    await sendJson('/api/listings/import', 'POST', { csv }),
  );
}

export async function setListingFavorite(
  id: string,
  input: FavoriteUpsertInput,
): Promise<Favorite> {
  return favoriteSchema.parse(
    await sendJson(
      `/api/listings/${encodeURIComponent(id)}/favorite`,
      'PUT',
      input,
    ),
  );
}

export async function removeListingFavorite(id: string): Promise<void> {
  await sendJson(`/api/listings/${encodeURIComponent(id)}/favorite`, 'DELETE');
}
