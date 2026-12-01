import type { Prisma } from '@phf/database';
import type {
  IntegrationStatus,
  SearchProfile,
  Source,
} from '@phf/shared-types';

export const searchProfileInclude = {
  sources: { include: { source: true } },
} satisfies Prisma.SearchProfileInclude;

export type SearchProfileRow = Prisma.SearchProfileGetPayload<{
  include: typeof searchProfileInclude;
}>;

export function keywordList(value: Prisma.JsonValue): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function toSource(row: {
  id: string;
  code: string;
  name: string;
  integrationStatus: IntegrationStatus;
}): Source {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    integrationStatus: row.integrationStatus,
  };
}

export function toSearchProfile(row: SearchProfileRow): SearchProfile {
  return {
    id: row.id,
    name: row.name,
    locationName: row.locationName,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusKm: row.radiusKm,
    priceMin: row.priceMin,
    priceMax: row.priceMax,
    rentPeriod: row.rentPeriod,
    bedroomsMin: row.bedroomsMin,
    bathroomsMin: row.bathroomsMin,
    landAreaMin: row.landAreaMin,
    buildingAreaMin: row.buildingAreaMin,
    furnished: row.furnished,
    includeKeywords: keywordList(row.includeKeywords),
    excludeKeywords: keywordList(row.excludeKeywords),
    sources: row.sources.map((link) => toSource(link.source)),
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
