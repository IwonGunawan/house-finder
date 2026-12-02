import { z } from 'zod';
import {
  MAX_AMOUNT,
  rentPeriodSchema,
  sourceSchema,
} from './search-profile.js';

export const listingStatusSchema = z.enum([
  'ACTIVE',
  'NOT_DETECTED',
  'REMOVED',
  'EXPIRED',
]);
export type ListingStatus = z.infer<typeof listingStatusSchema>;

export const shortlistStatusSchema = z.enum([
  'NEW',
  'INTERESTED',
  'CONTACTED',
  'SURVEY_SCHEDULED',
  'VISITED',
  'NEGOTIATING',
  'REJECTED',
  'RENTED_BY_ME',
]);
export type ShortlistStatus = z.infer<typeof shortlistStatusSchema>;

/** Only absolute http(s) URLs are accepted; the app never fetches them. */
const httpUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'URL harus berupa alamat http atau https.');

const amountSchema = z.number().int().min(0).max(MAX_AMOUNT);
const roomCountSchema = z.number().int().min(0).max(20);
const areaSchema = z.number().int().min(0).max(100_000);

/**
 * Field shapes only. Cross-field rules (title or URL, coordinate pair) live in
 * @phf/property-domain so the API, CSV import, and web form share them.
 */
const listingFields = {
  sourceCode: z.string().trim().min(1).max(50),
  externalId: z.string().trim().min(1).max(200).nullable(),
  url: httpUrlSchema.nullable(),
  title: z.string().trim().min(1).max(200).nullable(),
  description: z.string().trim().min(1).max(5000).nullable(),
  price: amountSchema.nullable(),
  rentPeriod: rentPeriodSchema.nullable(),
  locationName: z.string().trim().min(1).max(120).nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  bedrooms: roomCountSchema.nullable(),
  bathrooms: roomCountSchema.nullable(),
  landArea: areaSchema.nullable(),
  buildingArea: areaSchema.nullable(),
  listedAt: z.iso.datetime().nullable(),
  status: listingStatusSchema.nullable(),
};

/** Shape shared by the manual form and CSV rows (source is resolved later). */
export const listingDraftSchema = z
  .object(listingFields)
  .omit({ sourceCode: true })
  .partial();
export type ListingDraftInput = z.infer<typeof listingDraftSchema>;

export const listingCreateSchema = z
  .object(listingFields)
  .partial()
  .required({ sourceCode: true });
export type ListingCreateInput = z.infer<typeof listingCreateSchema>;

export const listingUpdateSchema = z.object(listingFields).partial();
export type ListingUpdateInput = z.infer<typeof listingUpdateSchema>;

export const favoriteSchema = z.object({
  id: z.string(),
  listingId: z.string(),
  note: z.string().nullable(),
  shortlistStatus: shortlistStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Favorite = z.infer<typeof favoriteSchema>;

export const favoriteUpsertSchema = z.object({
  note: z.string().trim().max(2000).nullable().optional(),
  shortlistStatus: shortlistStatusSchema.optional(),
});
export type FavoriteUpsertInput = z.infer<typeof favoriteUpsertSchema>;

export const listingAgeSchema = z.enum(['NEW', 'RECENT', 'OLD', 'UNKNOWN_AGE']);
export type ListingAge = z.infer<typeof listingAgeSchema>;

/**
 * Derived at read time from dates and status, never stored. `verification` is
 * the last recorded status; `null` means no verification has happened yet.
 */
export const listingClassificationSchema = z.object({
  age: listingAgeSchema,
  newlyDiscovered: z.boolean(),
  verification: listingStatusSchema.nullable(),
  needsVerification: z.boolean(),
});
export type ListingClassification = z.infer<typeof listingClassificationSchema>;

export const observationResultSchema = z.enum([
  'FOUND',
  'NOT_FOUND',
  'REMOVED',
  'EXPIRED',
]);
export type ObservationResult = z.infer<typeof observationResultSchema>;

export const listingVerifyInputSchema = z
  .object({
    result: observationResultSchema.default('FOUND'),
  })
  .default({ result: 'FOUND' });
export type ListingVerifyInput = z.infer<typeof listingVerifyInputSchema>;

export const priceChangeTypeSchema = z.enum([
  'INITIAL',
  'DECREASE',
  'INCREASE',
  'PERIOD_CHANGE',
  'UNAVAILABLE',
  'AVAILABLE',
]);
export type PriceChangeType = z.infer<typeof priceChangeTypeSchema>;

export const priceHistoryEntrySchema = z.object({
  id: z.string(),
  listingId: z.string(),
  price: z.number().int().nullable(),
  rentPeriod: rentPeriodSchema.nullable(),
  changeType: priceChangeTypeSchema,
  previousPrice: z.number().int().nullable(),
  previousRentPeriod: rentPeriodSchema.nullable(),
  observedAt: z.iso.datetime(),
});
export type PriceHistoryEntry = z.infer<typeof priceHistoryEntrySchema>;

export const priceHistoryListSchema = z.array(priceHistoryEntrySchema);

export const duplicateConfidenceSchema = z.enum(['HIGH', 'MEDIUM']);
export type DuplicateConfidence = z.infer<typeof duplicateConfidenceSchema>;

export const listingSchema = z.object({
  id: z.string(),
  source: sourceSchema,
  externalId: z.string().nullable(),
  url: z.string().nullable(),
  title: z.string().nullable(),
  description: z.string().nullable(),
  price: z.number().int().nullable(),
  rentPeriod: rentPeriodSchema.nullable(),
  locationName: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  bedrooms: z.number().int().nullable(),
  bathrooms: z.number().int().nullable(),
  landArea: z.number().int().nullable(),
  buildingArea: z.number().int().nullable(),
  listedAt: z.iso.datetime().nullable(),
  firstSeenAt: z.iso.datetime(),
  lastVerifiedAt: z.iso.datetime().nullable(),
  status: listingStatusSchema.nullable(),
  favorite: favoriteSchema.nullable(),
  classification: listingClassificationSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Listing = z.infer<typeof listingSchema>;

export const listingListSchema = z.array(listingSchema);

export const duplicateCandidateSchema = z.object({
  listing: listingSchema,
  confidence: duplicateConfidenceSchema,
  reasons: z.array(z.string()),
});
export type DuplicateCandidate = z.infer<typeof duplicateCandidateSchema>;

export const duplicateCandidateListSchema = z.array(duplicateCandidateSchema);

export const listingIdSchema = z.string().min(8).max(60);

export const listingImportInputSchema = z.object({
  csv: z
    .string()
    .min(1, 'Isi CSV kosong.')
    .max(1_000_000, 'CSV terlalu besar (maksimal 1 MB).'),
});
export type ListingImportInput = z.infer<typeof listingImportInputSchema>;

export const listingImportErrorSchema = z.object({
  row: z.number().int().positive(),
  message: z.string(),
});
export type ListingImportError = z.infer<typeof listingImportErrorSchema>;

export const listingImportResultSchema = z.object({
  imported: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  errors: z.array(listingImportErrorSchema),
});
export type ListingImportResult = z.infer<typeof listingImportResultSchema>;
