import type { Prisma } from '@phf/database';
import type {
  Favorite as FavoriteDto,
  Listing as ListingDto,
  ListingStatus,
  ShortlistStatus,
} from '@phf/shared-types';
import { toSource } from '../search-profiles/search-profile.mapper';

export const listingInclude = {
  source: true,
  favorite: true,
} satisfies Prisma.ListingInclude;

export type ListingRow = Prisma.ListingGetPayload<{
  include: typeof listingInclude;
}>;

export type FavoriteRow = Prisma.FavoriteGetPayload<object>;

export function toFavorite(row: FavoriteRow): FavoriteDto {
  return {
    id: row.id,
    listingId: row.listingId,
    note: row.note,
    shortlistStatus: row.shortlistStatus as ShortlistStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toListing(row: ListingRow): ListingDto {
  return {
    id: row.id,
    source: toSource(row.source),
    externalId: row.externalId,
    url: row.url,
    title: row.title,
    description: row.description,
    price: row.price,
    rentPeriod: row.rentPeriod,
    locationName: row.locationName,
    latitude: row.latitude,
    longitude: row.longitude,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    landArea: row.landArea,
    buildingArea: row.buildingArea,
    listedAt: row.listedAt?.toISOString() ?? null,
    firstSeenAt: row.firstSeenAt.toISOString(),
    lastVerifiedAt: row.lastVerifiedAt?.toISOString() ?? null,
    status: row.status as ListingStatus | null,
    favorite: row.favorite ? toFavorite(row.favorite) : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
