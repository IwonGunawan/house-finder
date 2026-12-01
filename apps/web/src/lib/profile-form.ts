import { validateSearchProfileCombination } from '@phf/property-domain';
import {
  apiErrorSchema,
  searchProfileCreateSchema,
  searchProfileUpdateSchema,
  type ApiIssue,
  type SearchProfile,
  type SearchProfileCreateInput,
  type SearchProfileUpdateInput,
} from '@phf/shared-types';

export type ProfileFormMode = 'create' | 'edit';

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

export function readKeywords(formData: FormData, field: string): string[] {
  const raw = formData.get(field);
  if (typeof raw !== 'string') {
    return [];
  }
  return raw
    .split(/[\n,]/)
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword.length > 0);
}

export function readFurnished(formData: FormData): boolean | null {
  const raw = formData.get('furnished');
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return null;
}

export function formDataToProfileInput(
  formData: FormData,
): SearchProfileUpdateInput {
  return {
    name: String(formData.get('name') ?? '').trim(),
    locationName: String(formData.get('locationName') ?? '').trim(),
    latitude: readOptionalNumber(formData, 'latitude'),
    longitude: readOptionalNumber(formData, 'longitude'),
    radiusKm: readOptionalNumber(formData, 'radiusKm'),
    priceMin: readOptionalNumber(formData, 'priceMin'),
    priceMax: readOptionalNumber(formData, 'priceMax'),
    rentPeriod: formData.get('rentPeriod') === 'YEARLY' ? 'YEARLY' : 'MONTHLY',
    bedroomsMin: readOptionalNumber(formData, 'bedroomsMin'),
    bathroomsMin: readOptionalNumber(formData, 'bathroomsMin'),
    landAreaMin: readOptionalNumber(formData, 'landAreaMin'),
    buildingAreaMin: readOptionalNumber(formData, 'buildingAreaMin'),
    furnished: readFurnished(formData),
    includeKeywords: readKeywords(formData, 'includeKeywords'),
    excludeKeywords: readKeywords(formData, 'excludeKeywords'),
    sourceCodes: formData.getAll('sourceCodes').map(String),
    isActive: formData.get('isActive') === 'on',
  };
}

function pick<T>(value: T | undefined | null, fallback: T | null): T | null {
  return value === undefined ? fallback : value;
}

export interface ProfileFormValidation {
  input?: SearchProfileCreateInput | SearchProfileUpdateInput;
  issues: ApiIssue[];
}

/**
 * Shape validation with Zod, then the same cross-field rules the API applies.
 * On edit, omitted fields fall back to the stored profile so a partial patch is
 * judged against the effective result.
 */
export function validateProfileForm(
  mode: ProfileFormMode,
  raw: SearchProfileUpdateInput,
  existing?: SearchProfile,
): ProfileFormValidation {
  const schema =
    mode === 'create' ? searchProfileCreateSchema : searchProfileUpdateSchema;
  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  const issues = validateSearchProfileCombination({
    latitude: pick(parsed.data.latitude, existing?.latitude ?? null),
    longitude: pick(parsed.data.longitude, existing?.longitude ?? null),
    radiusKm: pick(parsed.data.radiusKm, existing?.radiusKm ?? null),
    priceMin: pick(parsed.data.priceMin, existing?.priceMin ?? null),
    priceMax: pick(parsed.data.priceMax, existing?.priceMax ?? null),
  });

  return issues.length > 0 ? { issues } : { issues: [], input: parsed.data };
}

export function issuesFromErrorBody(body: unknown): ApiIssue[] {
  const parsed = apiErrorSchema.safeParse(body);
  if (parsed.success) {
    return parsed.data.issues ?? [{ path: '', message: parsed.data.message }];
  }
  return [{ path: '', message: 'Terjadi kesalahan yang tidak diketahui.' }];
}
