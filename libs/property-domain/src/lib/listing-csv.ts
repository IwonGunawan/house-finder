import {
  listingDraftSchema,
  type ListingDraftInput,
  type ListingImportError,
  type ListingStatus,
  type RentPeriod,
} from '@phf/shared-types';
import { parseCsv } from '@phf/shared-utils';
import { validateListingCombination } from './listing-combination.js';

export interface ListingCsvRow {
  /** 1-based row in the file; the header is row 1. */
  row: number;
  source: string;
  input: ListingDraftInput;
}

export interface ListingCsvParseResult {
  rows: ListingCsvRow[];
  errors: ListingImportError[];
}

const HEADER_ALIASES: Record<string, string[]> = {
  title: ['title', 'judul'],
  description: ['description', 'deskripsi'],
  url: ['url', 'link', 'url listing'],
  source: ['source', 'sumber', 'platform'],
  externalId: ['externalId', 'external id', 'id eksternal'],
  price: ['price', 'harga'],
  rentPeriod: ['rentPeriod', 'rent period', 'periode sewa', 'periode'],
  locationName: ['locationName', 'location', 'nama lokasi', 'lokasi'],
  latitude: ['latitude', 'lat'],
  longitude: ['longitude', 'lng', 'lon'],
  bedrooms: ['bedrooms', 'kamar tidur'],
  bathrooms: ['bathrooms', 'kamar mandi'],
  landArea: ['landArea', 'land area', 'luas tanah'],
  buildingArea: ['buildingArea', 'building area', 'luas bangunan'],
  listedAt: ['listedAt', 'listed at', 'tanggal publikasi'],
  status: ['status'],
};

/** Header matching is case-insensitive and ignores spaces/punctuation. */
function canonicalHeader(value: string): string | null {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  for (const [canonical, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.some((alias) => canonicalHeaderName(alias) === normalized)) {
      return canonical;
    }
  }
  return null;
}

function canonicalHeaderName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function blankToNull(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

function parseInteger(value: string, label: string): number {
  if (/^\d+$/.test(value)) {
    return Number(value);
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(value)) {
    return Number(value.replaceAll('.', ''));
  }
  throw new Error(`${label} harus berupa angka bulat.`);
}

function parseCoordinate(value: string, label: string): number {
  if (!/^-?\d+(\.\d+)?$/.test(value)) {
    throw new Error(`${label} harus berupa angka.`);
  }
  return Number(value);
}

function parseRentPeriod(value: string): RentPeriod {
  const normalized = value.toUpperCase().replace(/[^A-Z]/g, '');
  if (['MONTHLY', 'MONTH', 'BULANAN', 'PERBULAN'].includes(normalized)) {
    return 'MONTHLY';
  }
  if (['YEARLY', 'YEAR', 'TAHUNAN', 'PERTAHUN'].includes(normalized)) {
    return 'YEARLY';
  }
  throw new Error('periode sewa harus MONTHLY/YEARLY (bulanan/tahunan).');
}

function parseListingStatus(value: string): ListingStatus {
  const normalized = value.trim().toUpperCase();
  const allowed: ListingStatus[] = [
    'ACTIVE',
    'NOT_DETECTED',
    'REMOVED',
    'EXPIRED',
  ];
  if (!allowed.includes(normalized as ListingStatus)) {
    throw new Error(
      'status harus ACTIVE, NOT_DETECTED, REMOVED, atau EXPIRED.',
    );
  }
  return normalized as ListingStatus;
}

function parseDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      throw new Error('tanggal publikasi tidak valid.');
    }
    return date.toISOString();
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(
      'tanggal publikasi harus YYYY-MM-DD atau ISO 8601 lengkap.',
    );
  }
  return date.toISOString();
}

function issueMessage(errors: string[]): string {
  return [...new Set(errors)].join(' ');
}

/**
 * Maps a user-provided CSV to validated listing drafts. Valid rows are
 * returned even when other rows fail; the API reports per-row errors instead of
 * rejecting the whole file. The source is left as text because resolving it
 * requires the database catalog.
 */
export function parseListingCsv(csv: string): ListingCsvParseResult {
  let table: string[][];
  try {
    table = parseCsv(csv);
  } catch (error) {
    return {
      rows: [],
      errors: [
        {
          row: 1,
          message: error instanceof Error ? error.message : 'CSV tidak valid.',
        },
      ],
    };
  }

  if (table.length === 0) {
    return { rows: [], errors: [{ row: 1, message: 'CSV kosong.' }] };
  }

  const columns = new Map<string, number>();
  const headerErrors: string[] = [];

  table[0].forEach((header, index) => {
    const canonical = canonicalHeader(header);
    if (!canonical) {
      return;
    }
    if (columns.has(canonical)) {
      headerErrors.push(`Kolom "${header.trim()}" muncul lebih dari sekali.`);
      return;
    }
    columns.set(canonical, index);
  });

  if (!columns.has('source')) {
    headerErrors.push('Kolom "source" wajib ada.');
  }
  if (!columns.has('title') && !columns.has('url')) {
    headerErrors.push('Kolom "title" atau "url" wajib ada.');
  }

  if (headerErrors.length > 0) {
    return {
      rows: [],
      errors: [{ row: 1, message: issueMessage(headerErrors) }],
    };
  }

  const rows: ListingCsvRow[] = [];
  const errors: ListingImportError[] = [];

  for (let index = 1; index < table.length; index += 1) {
    const rowNumber = index + 1;
    const cells = table[index];
    const cell = (field: string): string | null => {
      const column = columns.get(field);
      return column === undefined ? null : blankToNull(cells[column]);
    };

    const rowErrors: string[] = [];
    const source = cell('source');
    if (!source) {
      rowErrors.push('source wajib diisi.');
    }

    const draft: ListingDraftInput = {
      externalId: cell('externalId'),
      url: cell('url'),
      title: cell('title'),
      description: cell('description'),
      locationName: cell('locationName'),
    };

    const numericFields: {
      field: keyof ListingDraftInput;
      label: string;
      integer: boolean;
    }[] = [
      { field: 'price', label: 'harga', integer: true },
      { field: 'bedrooms', label: 'kamar tidur', integer: true },
      { field: 'bathrooms', label: 'kamar mandi', integer: true },
      { field: 'landArea', label: 'luas tanah', integer: true },
      { field: 'buildingArea', label: 'luas bangunan', integer: true },
      { field: 'latitude', label: 'latitude', integer: false },
      { field: 'longitude', label: 'longitude', integer: false },
    ];

    for (const { field, label, integer } of numericFields) {
      const value = cell(field);
      if (value === null) {
        continue;
      }
      try {
        const parsed = integer
          ? parseInteger(value, label)
          : parseCoordinate(value, label);
        (draft as Record<string, unknown>)[field] = parsed;
      } catch (error) {
        rowErrors.push(
          error instanceof Error ? error.message : `${label} tidak valid.`,
        );
      }
    }

    const period = cell('rentPeriod');
    if (period) {
      try {
        draft.rentPeriod = parseRentPeriod(period);
      } catch (error) {
        rowErrors.push(
          error instanceof Error ? error.message : 'periode tidak valid.',
        );
      }
    }

    const status = cell('status');
    if (status) {
      try {
        draft.status = parseListingStatus(status);
      } catch (error) {
        rowErrors.push(
          error instanceof Error ? error.message : 'status tidak valid.',
        );
      }
    }

    const listedAt = cell('listedAt');
    if (listedAt) {
      try {
        draft.listedAt = parseDate(listedAt);
      } catch (error) {
        rowErrors.push(
          error instanceof Error ? error.message : 'tanggal tidak valid.',
        );
      }
    }

    const parsed = listingDraftSchema.safeParse(draft);
    if (!parsed.success) {
      rowErrors.push(
        ...parsed.error.issues.map((issue) => {
          const path = issue.path.join('.');
          return path ? `${path}: ${issue.message}` : issue.message;
        }),
      );
    } else {
      const domainIssues = validateListingCombination({
        title: parsed.data.title ?? null,
        url: parsed.data.url ?? null,
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
      });
      rowErrors.push(
        ...domainIssues.map((issue) => `${issue.path}: ${issue.message}`),
      );
    }

    if (source && rowErrors.length === 0 && parsed.success) {
      rows.push({ row: rowNumber, source, input: parsed.data });
    } else if (rowErrors.length > 0) {
      errors.push({ row: rowNumber, message: issueMessage(rowErrors) });
    }
  }

  return { rows, errors };
}
