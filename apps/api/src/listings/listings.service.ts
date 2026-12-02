import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '@phf/database';
import {
  assessDuplicate,
  normalizeListingUrl,
  observationResultToStatus,
  parseListingCsv,
  validateListingCombination,
} from '@phf/property-domain';
import { ListingChangeRecorder, toListingState } from '@phf/monitoring-engine';
import type {
  DuplicateCandidate,
  Favorite,
  FavoriteUpsertInput,
  Listing,
  ListingCreateInput,
  ListingDraftInput,
  ListingImportResult,
  ListingUpdateInput,
  ListingVerifyInput,
  PriceHistoryEntry,
} from '@phf/shared-types';
import {
  listingInclude,
  toFavorite,
  toListing,
  toPriceHistoryEntry,
} from './listing.mapper';

const MAX_IMPORT_ROWS = 500;

type Transaction = Prisma.TransactionClient;

interface ListingDraft {
  externalId: string | null;
  url: string | null;
  title: string | null;
  description: string | null;
  price: number | null;
  rentPeriod: 'MONTHLY' | 'YEARLY' | null;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  landArea: number | null;
  buildingArea: number | null;
  listedAt: string | null;
  status: 'ACTIVE' | 'NOT_DETECTED' | 'REMOVED' | 'EXPIRED' | null;
}

const CONFIDENCE_RANK = { HIGH: 0, MEDIUM: 1 } as const;

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly recorder: ListingChangeRecorder,
  ) {}

  async list(): Promise<Listing[]> {
    const now = new Date();
    const rows = await this.prisma.listing.findMany({
      include: listingInclude,
      orderBy: [{ firstSeenAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map((row) => toListing(row, now));
  }

  async get(id: string): Promise<Listing> {
    const row = await this.prisma.listing.findUnique({
      where: { id },
      include: listingInclude,
    });
    if (!row) {
      throw new NotFoundException(`Listing ${id} tidak ditemukan.`);
    }
    return toListing(row);
  }

  async create(input: ListingCreateInput): Promise<Listing> {
    const source = await this.resolveSource(input.sourceCode);
    const row = await this.prisma.$transaction((tx) =>
      this.persistListing(tx, source.id, input, 'MANUAL_ENTRY'),
    );
    return toListing(row);
  }

  async update(id: string, input: ListingUpdateInput): Promise<Listing> {
    const sourceId =
      input.sourceCode === undefined
        ? undefined
        : (await this.resolveSource(input.sourceCode)).id;

    const row = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.listing.findUnique({
        where: { id },
        include: listingInclude,
      });
      if (!existing) {
        throw new NotFoundException(`Listing ${id} tidak ditemukan.`);
      }

      const title = input.title !== undefined ? input.title : existing.title;
      const url = input.url !== undefined ? input.url : existing.url;
      const latitude =
        input.latitude !== undefined ? input.latitude : existing.latitude;
      const longitude =
        input.longitude !== undefined ? input.longitude : existing.longitude;
      const externalId =
        input.externalId !== undefined ? input.externalId : existing.externalId;
      const urlNormalized = url === null ? null : this.normalizeUrl(url);

      this.assertCombination({ title, url, latitude, longitude });
      await this.assertNoDuplicate(tx, {
        sourceId: sourceId ?? existing.sourceId,
        externalId,
        urlNormalized,
        excludeId: id,
      });

      const data: Prisma.ListingUncheckedUpdateInput = {};
      if (sourceId !== undefined) data.sourceId = sourceId;
      if (input.externalId !== undefined) data.externalId = input.externalId;
      if (input.url !== undefined) {
        data.url = input.url;
        data.urlNormalized = urlNormalized;
      }
      if (input.title !== undefined) data.title = input.title;
      if (input.description !== undefined) {
        data.description = input.description;
      }
      if (input.price !== undefined) data.price = input.price;
      if (input.rentPeriod !== undefined) data.rentPeriod = input.rentPeriod;
      if (input.locationName !== undefined) {
        data.locationName = input.locationName;
      }
      if (input.latitude !== undefined) data.latitude = input.latitude;
      if (input.longitude !== undefined) data.longitude = input.longitude;
      if (input.bedrooms !== undefined) data.bedrooms = input.bedrooms;
      if (input.bathrooms !== undefined) data.bathrooms = input.bathrooms;
      if (input.landArea !== undefined) data.landArea = input.landArea;
      if (input.buildingArea !== undefined) {
        data.buildingArea = input.buildingArea;
      }
      if (input.listedAt !== undefined) {
        data.listedAt =
          input.listedAt === null ? null : new Date(input.listedAt);
      }
      if (input.status !== undefined) data.status = input.status;

      const updated = await this.writeListing(() =>
        tx.listing.update({ where: { id }, data, include: listingInclude }),
      );
      await this.recorder.record(tx, {
        before: toListingState(existing),
        after: toListingState(updated),
        origin: 'MANUAL_EDIT',
      });
      return updated;
    });
    return toListing(row);
  }

  async verify(id: string, input: ListingVerifyInput): Promise<Listing> {
    const now = new Date();
    const row = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.listing.findUnique({
        where: { id },
        include: listingInclude,
      });
      if (!existing) {
        throw new NotFoundException(`Listing ${id} tidak ditemukan.`);
      }

      const updated = await tx.listing.update({
        where: { id },
        data: {
          status: observationResultToStatus(input.result),
          lastVerifiedAt: now,
        },
        include: listingInclude,
      });
      await this.recorder.record(tx, {
        before: toListingState(existing),
        after: toListingState(updated),
        origin: 'MANUAL_VERIFICATION',
        result: input.result,
        observedAt: now,
      });
      return updated;
    });
    return toListing(row, now);
  }

  async priceHistory(id: string): Promise<PriceHistoryEntry[]> {
    await this.assertListingExists(id);
    const rows = await this.prisma.listingPriceHistory.findMany({
      where: { listingId: id },
      orderBy: [{ observedAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toPriceHistoryEntry);
  }

  /**
   * Candidates that may describe the same property. Only a flag for the user to
   * review; listings are never merged automatically.
   */
  async duplicates(id: string): Promise<DuplicateCandidate[]> {
    const target = await this.prisma.listing.findUnique({
      where: { id },
      include: listingInclude,
    });
    if (!target) {
      throw new NotFoundException(`Listing ${id} tidak ditemukan.`);
    }

    const now = new Date();
    const others = await this.prisma.listing.findMany({
      where: { id: { not: id } },
      include: listingInclude,
    });
    const targetState = toListingState(target);

    const candidates: DuplicateCandidate[] = [];
    for (const other of others) {
      const assessment = assessDuplicate(targetState, toListingState(other));
      if (assessment.confidence === null) {
        continue;
      }
      candidates.push({
        listing: toListing(other, now),
        confidence: assessment.confidence,
        reasons: assessment.reasons,
      });
    }
    return candidates.sort(
      (left, right) =>
        CONFIDENCE_RANK[left.confidence] - CONFIDENCE_RANK[right.confidence],
    );
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.listing.deleteMany({ where: { id } });
    if (count === 0) {
      throw new NotFoundException(`Listing ${id} tidak ditemukan.`);
    }
  }

  async setFavorite(id: string, input: FavoriteUpsertInput): Promise<Favorite> {
    await this.assertListingExists(id);
    const note =
      input.note === undefined
        ? undefined
        : input.note === null
          ? null
          : input.note.trim() || null;

    const favorite = await this.prisma.favorite.upsert({
      where: { listingId: id },
      create: {
        listingId: id,
        note: note ?? null,
        shortlistStatus: input.shortlistStatus ?? 'NEW',
      },
      update: {
        ...(note !== undefined ? { note } : {}),
        ...(input.shortlistStatus !== undefined
          ? { shortlistStatus: input.shortlistStatus }
          : {}),
      },
    });
    return toFavorite(favorite);
  }

  async removeFavorite(id: string): Promise<void> {
    await this.assertListingExists(id);
    await this.prisma.favorite.deleteMany({ where: { listingId: id } });
  }

  async importCsv(csv: string): Promise<ListingImportResult> {
    const parsed = parseListingCsv(csv);
    if (parsed.rows.length > MAX_IMPORT_ROWS) {
      throw new BadRequestException(
        `Maksimal ${MAX_IMPORT_ROWS} baris listing per impor.`,
      );
    }

    const sources = await this.prisma.source.findMany();
    const sourcesByKey = new Map<string, { id: string }>();
    for (const source of sources) {
      sourcesByKey.set(source.code.toLowerCase(), { id: source.id });
      sourcesByKey.set(source.name.toLowerCase(), { id: source.id });
    }

    const errors = [...parsed.errors];
    let imported = 0;
    let skipped = 0;

    for (const row of parsed.rows) {
      const source = sourcesByKey.get(row.source.toLowerCase());
      if (!source) {
        errors.push({
          row: row.row,
          message: `Sumber "${row.source}" tidak dikenal.`,
        });
        continue;
      }

      try {
        await this.prisma.$transaction((tx) =>
          this.persistListing(tx, source.id, row.input, 'CSV_IMPORT'),
        );
        imported += 1;
      } catch (error) {
        if (error instanceof ConflictException) {
          skipped += 1;
        } else if (error instanceof BadRequestException) {
          errors.push({
            row: row.row,
            message: badRequestMessage(error),
          });
        } else {
          this.logger.error(
            `Gagal mengimpor baris ${row.row}`,
            error instanceof Error ? error.stack : String(error),
          );
          errors.push({
            row: row.row,
            message: 'Baris gagal disimpan karena kesalahan internal.',
          });
        }
      }
    }

    errors.sort((left, right) => left.row - right.row);
    return { imported, skipped, errors };
  }

  private async persistListing(
    tx: Transaction,
    sourceId: string,
    input: ListingDraftInput,
    origin: 'MANUAL_ENTRY' | 'CSV_IMPORT',
  ) {
    const draft: ListingDraft = {
      externalId: input.externalId ?? null,
      url: input.url ?? null,
      title: input.title ?? null,
      description: input.description ?? null,
      price: input.price ?? null,
      rentPeriod: input.rentPeriod ?? null,
      locationName: input.locationName ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      bedrooms: input.bedrooms ?? null,
      bathrooms: input.bathrooms ?? null,
      landArea: input.landArea ?? null,
      buildingArea: input.buildingArea ?? null,
      listedAt: input.listedAt ?? null,
      status: input.status ?? null,
    };

    this.assertCombination(draft);
    const urlNormalized =
      draft.url === null ? null : this.normalizeUrl(draft.url);
    await this.assertNoDuplicate(tx, {
      sourceId,
      externalId: draft.externalId,
      urlNormalized,
    });

    const row = await this.writeListing(() =>
      tx.listing.create({
        data: {
          sourceId,
          externalId: draft.externalId,
          url: draft.url,
          urlNormalized,
          title: draft.title,
          description: draft.description,
          price: draft.price,
          rentPeriod: draft.rentPeriod,
          locationName: draft.locationName,
          latitude: draft.latitude,
          longitude: draft.longitude,
          bedrooms: draft.bedrooms,
          bathrooms: draft.bathrooms,
          landArea: draft.landArea,
          buildingArea: draft.buildingArea,
          listedAt: draft.listedAt === null ? null : new Date(draft.listedAt),
          status: draft.status,
        },
        include: listingInclude,
      }),
    );

    await this.recorder.record(tx, {
      before: null,
      after: toListingState(row),
      origin,
    });
    return row;
  }

  private normalizeUrl(url: string): string {
    try {
      return normalizeListingUrl(url);
    } catch {
      throw new BadRequestException({
        message: 'Data tidak valid.',
        issues: [{ path: 'url', message: 'URL listing tidak valid.' }],
      });
    }
  }

  private assertCombination(identity: {
    title: string | null;
    url: string | null;
    latitude: number | null;
    longitude: number | null;
  }): void {
    const issues = validateListingCombination(identity);
    if (issues.length > 0) {
      throw new BadRequestException({
        message: 'Data listing tidak lengkap.',
        issues,
      });
    }
  }

  private async assertNoDuplicate(
    tx: Transaction,
    candidate: {
      sourceId: string;
      externalId: string | null;
      urlNormalized: string | null;
      excludeId?: string;
    },
  ): Promise<void> {
    const exclude = candidate.excludeId
      ? { id: { not: candidate.excludeId } }
      : {};

    if (candidate.urlNormalized !== null) {
      const duplicate = await tx.listing.findFirst({
        where: { urlNormalized: candidate.urlNormalized, ...exclude },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException({
          message: 'Listing sudah tersimpan.',
          issues: [
            {
              path: 'url',
              message: 'URL listing ini sudah ada di database.',
            },
          ],
        });
      }
    }

    if (candidate.externalId !== null) {
      const duplicate = await tx.listing.findFirst({
        where: {
          sourceId: candidate.sourceId,
          externalId: candidate.externalId,
          ...exclude,
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException({
          message: 'Listing sudah tersimpan.',
          issues: [
            {
              path: 'externalId',
              message: 'External ID ini sudah dipakai untuk sumber yang sama.',
            },
          ],
        });
      }
    }
  }

  private async resolveSource(code: string) {
    const source = await this.prisma.source.findUnique({ where: { code } });
    if (!source) {
      throw new BadRequestException({
        message: 'Sumber tidak dikenal.',
        issues: [
          { path: 'sourceCode', message: `Sumber "${code}" tidak dikenal.` },
        ],
      });
    }
    return source;
  }

  private async assertListingExists(id: string): Promise<void> {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!listing) {
      throw new NotFoundException(`Listing ${id} tidak ditemukan.`);
    }
  }

  /** Maps the unique-constraint race (P2002) to a 409 response. */
  private async writeListing<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          message: 'Listing sudah tersimpan.',
          issues: [
            {
              path: 'url',
              message: 'URL atau external ID listing sudah ada.',
            },
          ],
        });
      }
      throw error;
    }
  }
}

function badRequestMessage(error: BadRequestException): string {
  const response = error.getResponse();
  if (typeof response === 'string') {
    return response;
  }
  if (
    typeof response === 'object' &&
    response !== null &&
    'issues' in response &&
    Array.isArray(response.issues)
  ) {
    return response.issues
      .map((issue) => {
        if (typeof issue === 'object' && issue !== null && 'message' in issue) {
          return String(issue.message);
        }
        return String(issue);
      })
      .join(' ');
  }
  return 'Baris tidak valid.';
}
