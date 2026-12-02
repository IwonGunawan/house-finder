import { validateListingCombination } from '@phf/property-domain';
import {
  listingCreateSchema,
  listingUpdateSchema,
  type ApiIssue,
  type Listing,
  type ListingCreateInput,
  type ListingStatus,
  type ListingUpdateInput,
  type RentPeriod,
} from '@phf/shared-types';

export type ListingFormMode = 'create' | 'edit';

export function readOptionalNumber(
  formData: FormData,
  field: string,
): number | null {
  const raw = formData.get(field);
  if (typeof raw !== 'string' || raw.trim() === '') {
    return null;
  }
  return Number(raw);
}

export function readOptionalText(
  formData: FormData,
  field: string,
): string | null {
  const raw = formData.get(field);
  if (typeof raw !== 'string' || raw.trim() === '') {
    return null;
  }
  return raw.trim();
}

function readDate(formData: FormData, field: string): string | null {
  const raw = readOptionalText(formData, field);
  return raw === null ? null : `${raw}T00:00:00.000Z`;
}

function readRentPeriod(formData: FormData): RentPeriod | null {
  const raw = formData.get('rentPeriod');
  if (raw === 'MONTHLY' || raw === 'YEARLY') return raw;
  return null;
}

function readStatus(formData: FormData): ListingStatus | null {
  const raw = formData.get('status');
  if (
    raw === 'ACTIVE' ||
    raw === 'NOT_DETECTED' ||
    raw === 'REMOVED' ||
    raw === 'EXPIRED'
  ) {
    return raw;
  }
  return null;
}

export function formDataToListingInput(formData: FormData): ListingUpdateInput {
  return {
    sourceCode: String(formData.get('sourceCode') ?? '').trim(),
    externalId: readOptionalText(formData, 'externalId'),
    url: readOptionalText(formData, 'url'),
    title: readOptionalText(formData, 'title'),
    description: readOptionalText(formData, 'description'),
    price: readOptionalNumber(formData, 'price'),
    rentPeriod: readRentPeriod(formData),
    locationName: readOptionalText(formData, 'locationName'),
    latitude: readOptionalNumber(formData, 'latitude'),
    longitude: readOptionalNumber(formData, 'longitude'),
    bedrooms: readOptionalNumber(formData, 'bedrooms'),
    bathrooms: readOptionalNumber(formData, 'bathrooms'),
    landArea: readOptionalNumber(formData, 'landArea'),
    buildingArea: readOptionalNumber(formData, 'buildingArea'),
    listedAt: readDate(formData, 'listedAt'),
    status: readStatus(formData),
  };
}

function pick<T>(value: T | undefined | null, fallback: T | null): T | null {
  return value === undefined ? fallback : value;
}

export interface ListingFormValidation {
  input?: ListingCreateInput | ListingUpdateInput;
  issues: ApiIssue[];
}

/**
 * Shape validation with Zod, then the same cross-field rules the API applies.
 * On edit, omitted fields fall back to the stored listing so a partial patch is
 * judged against the effective result.
 */
export function validateListingForm(
  mode: ListingFormMode,
  raw: ListingUpdateInput,
  existing?: Listing,
): ListingFormValidation {
  const schema = mode === 'create' ? listingCreateSchema : listingUpdateSchema;
  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  const issues = validateListingCombination({
    title: pick(parsed.data.title, existing?.title ?? null),
    url: pick(parsed.data.url, existing?.url ?? null),
    latitude: pick(parsed.data.latitude, existing?.latitude ?? null),
    longitude: pick(parsed.data.longitude, existing?.longitude ?? null),
  });

  return issues.length > 0 ? { issues } : { issues: [], input: parsed.data };
}
