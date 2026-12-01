import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@phf/database';
import type { Prisma } from '@phf/database';
import {
  validateSearchProfileCombination,
  type SearchProfileCombination,
} from '@phf/property-domain';
import type {
  SearchProfile,
  SearchProfileCreateInput,
  SearchProfileUpdateInput,
} from '@phf/shared-types';
import { searchProfileInclude, toSearchProfile } from './search-profile.mapper';

@Injectable()
export class SearchProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<SearchProfile[]> {
    const rows = await this.prisma.searchProfile.findMany({
      include: searchProfileInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toSearchProfile);
  }

  async get(id: string): Promise<SearchProfile> {
    const row = await this.prisma.searchProfile.findUnique({
      where: { id },
      include: searchProfileInclude,
    });
    if (!row) {
      throw new NotFoundException(`Search profile ${id} tidak ditemukan.`);
    }
    return toSearchProfile(row);
  }

  async create(input: SearchProfileCreateInput): Promise<SearchProfile> {
    const sources = await this.resolveSources(input.sourceCodes ?? []);
    this.assertCombination({
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      radiusKm: input.radiusKm ?? null,
      priceMin: input.priceMin ?? null,
      priceMax: input.priceMax ?? null,
    });

    const row = await this.prisma.searchProfile.create({
      data: {
        name: input.name,
        locationName: input.locationName,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        radiusKm: input.radiusKm ?? null,
        priceMin: input.priceMin ?? null,
        priceMax: input.priceMax ?? null,
        rentPeriod: input.rentPeriod ?? 'MONTHLY',
        bedroomsMin: input.bedroomsMin ?? null,
        bathroomsMin: input.bathroomsMin ?? null,
        landAreaMin: input.landAreaMin ?? null,
        buildingAreaMin: input.buildingAreaMin ?? null,
        furnished: input.furnished ?? null,
        includeKeywords: input.includeKeywords ?? [],
        excludeKeywords: input.excludeKeywords ?? [],
        isActive: input.isActive ?? true,
        sources: {
          create: sources.map((source) => ({ sourceId: source.id })),
        },
      },
      include: searchProfileInclude,
    });
    return toSearchProfile(row);
  }

  async update(
    id: string,
    input: SearchProfileUpdateInput,
  ): Promise<SearchProfile> {
    const existing = await this.prisma.searchProfile.findUnique({
      where: { id },
      include: searchProfileInclude,
    });
    if (!existing) {
      throw new NotFoundException(`Search profile ${id} tidak ditemukan.`);
    }

    const sources =
      input.sourceCodes === undefined
        ? undefined
        : await this.resolveSources(input.sourceCodes);

    // Cross-field rules need the merged profile, not just the patch.
    this.assertCombination({
      latitude:
        input.latitude !== undefined ? input.latitude : existing.latitude,
      longitude:
        input.longitude !== undefined ? input.longitude : existing.longitude,
      radiusKm:
        input.radiusKm !== undefined ? input.radiusKm : existing.radiusKm,
      priceMin:
        input.priceMin !== undefined ? input.priceMin : existing.priceMin,
      priceMax:
        input.priceMax !== undefined ? input.priceMax : existing.priceMax,
    });

    const row = await this.prisma.$transaction(async (tx) => {
      if (sources) {
        await tx.searchProfileSource.deleteMany({
          where: { searchProfileId: id },
        });
        if (sources.length > 0) {
          await tx.searchProfileSource.createMany({
            data: sources.map((source) => ({
              searchProfileId: id,
              sourceId: source.id,
            })),
          });
        }
      }
      return tx.searchProfile.update({
        where: { id },
        data: updateData(input),
        include: searchProfileInclude,
      });
    });
    return toSearchProfile(row);
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.searchProfile.deleteMany({
      where: { id },
    });
    if (count === 0) {
      throw new NotFoundException(`Search profile ${id} tidak ditemukan.`);
    }
  }

  private async resolveSources(
    codes: string[],
  ): Promise<{ id: string; code: string }[]> {
    if (codes.length === 0) {
      return [];
    }
    const rows = await this.prisma.source.findMany({
      where: { code: { in: codes } },
      select: { id: true, code: true },
    });
    const known = new Set(rows.map((row) => row.code));
    const unknown = codes.filter((code) => !known.has(code));
    if (unknown.length > 0) {
      throw new BadRequestException({
        message: 'Sumber tidak dikenal.',
        issues: unknown.map((code) => ({
          path: 'sourceCodes',
          message: `Sumber "${code}" tidak dikenal.`,
        })),
      });
    }
    return rows;
  }

  private assertCombination(combination: SearchProfileCombination): void {
    const issues = validateSearchProfileCombination(combination);
    if (issues.length > 0) {
      throw new BadRequestException({
        message: 'Kombinasi profil tidak valid.',
        issues,
      });
    }
  }
}

function updateData(
  input: SearchProfileUpdateInput,
): Prisma.SearchProfileUpdateInput {
  const data: Prisma.SearchProfileUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.locationName !== undefined) data.locationName = input.locationName;
  if (input.latitude !== undefined) data.latitude = input.latitude;
  if (input.longitude !== undefined) data.longitude = input.longitude;
  if (input.radiusKm !== undefined) data.radiusKm = input.radiusKm;
  if (input.priceMin !== undefined) data.priceMin = input.priceMin;
  if (input.priceMax !== undefined) data.priceMax = input.priceMax;
  if (input.rentPeriod !== undefined) data.rentPeriod = input.rentPeriod;
  if (input.bedroomsMin !== undefined) data.bedroomsMin = input.bedroomsMin;
  if (input.bathroomsMin !== undefined) data.bathroomsMin = input.bathroomsMin;
  if (input.landAreaMin !== undefined) data.landAreaMin = input.landAreaMin;
  if (input.buildingAreaMin !== undefined) {
    data.buildingAreaMin = input.buildingAreaMin;
  }
  if (input.furnished !== undefined) data.furnished = input.furnished;
  if (input.includeKeywords !== undefined) {
    data.includeKeywords = input.includeKeywords;
  }
  if (input.excludeKeywords !== undefined) {
    data.excludeKeywords = input.excludeKeywords;
  }
  if (input.isActive !== undefined) data.isActive = input.isActive;
  return data;
}
