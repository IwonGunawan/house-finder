import type { Prisma, PrismaService } from '@phf/database';
import type { ProfileMatchCriteria } from '@phf/property-domain';

export type DatabaseTransaction = Prisma.TransactionClient;

/** Loads every active search profile in the shape the matching rules use. */
export async function loadActiveProfileCriteria(
  tx: DatabaseTransaction | PrismaService,
): Promise<ProfileMatchCriteria[]> {
  const profiles = await tx.searchProfile.findMany({
    where: { isActive: true },
    include: { sources: { include: { source: true } } },
  });

  return profiles.map((profile) => ({
    sourceCodes: profile.sources.map((link) => link.source.code),
    latitude: profile.latitude,
    longitude: profile.longitude,
    radiusKm: profile.radiusKm,
    priceMin: profile.priceMin,
    priceMax: profile.priceMax,
    rentPeriod: profile.rentPeriod,
    bedroomsMin: profile.bedroomsMin,
    bathroomsMin: profile.bathroomsMin,
    landAreaMin: profile.landAreaMin,
    buildingAreaMin: profile.buildingAreaMin,
    includeKeywords: stringArray(profile.includeKeywords),
    excludeKeywords: stringArray(profile.excludeKeywords),
  }));
}

function stringArray(value: Prisma.JsonValue): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}
