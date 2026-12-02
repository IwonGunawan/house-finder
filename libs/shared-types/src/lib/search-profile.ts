import { z } from 'zod';

export const integrationStatusSchema = z.enum([
  'AVAILABLE',
  'PENDING_REVIEW',
  'MANUAL_ONLY',
  'DISABLED',
]);
export type IntegrationStatus = z.infer<typeof integrationStatusSchema>;

export const rentPeriodSchema = z.enum(['MONTHLY', 'YEARLY']);
export type RentPeriod = z.infer<typeof rentPeriodSchema>;

/** Highest accepted price/rent is Rp 2.000.000.000 (Prisma Int is 32-bit). */
export const MAX_AMOUNT = 2_000_000_000;

export const sourceSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  integrationStatus: integrationStatusSchema,
});
export type Source = z.infer<typeof sourceSchema>;

export const sourceListSchema = z.array(sourceSchema);

export const sourceIdSchema = z.string().min(3).max(60);

export const sourceUpdateSchema = z.object({
  integrationStatus: integrationStatusSchema,
});
export type SourceUpdateInput = z.infer<typeof sourceUpdateSchema>;

const amountSchema = z.number().int().min(0).max(MAX_AMOUNT);
const roomCountSchema = z.number().int().min(0).max(20);
const areaSchema = z.number().int().min(0).max(100_000);

const uniqueKeywords = z
  .array(z.string().trim().min(1).max(50))
  .max(20)
  .transform((keywords) => [...new Set(keywords)]);

const uniqueSourceCodes = z
  .array(z.string().trim().min(1).max(50))
  .max(20)
  .transform((codes) => [...new Set(codes)]);

/**
 * Field shapes only. Cross-field rules (radius needs coordinates, price range)
 * live in @phf/property-domain so the API and the web form share them.
 */
const searchProfileFields = {
  name: z.string().trim().min(1).max(100),
  locationName: z.string().trim().min(1).max(120),
  // Null clears the value (the web form sends null for empty inputs).
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  radiusKm: z.number().positive().max(100).nullable(),
  priceMin: amountSchema.nullable(),
  priceMax: amountSchema.nullable(),
  rentPeriod: rentPeriodSchema,
  bedroomsMin: roomCountSchema.nullable(),
  bathroomsMin: roomCountSchema.nullable(),
  landAreaMin: areaSchema.nullable(),
  buildingAreaMin: areaSchema.nullable(),
  furnished: z.boolean().nullable(),
  includeKeywords: uniqueKeywords,
  excludeKeywords: uniqueKeywords,
  sourceCodes: uniqueSourceCodes,
  isActive: z.boolean(),
};

export const searchProfileCreateSchema = z
  .object(searchProfileFields)
  .partial()
  .required({ name: true, locationName: true });

export const searchProfileUpdateSchema = z
  .object(searchProfileFields)
  .partial();

export type SearchProfileCreateInput = z.infer<
  typeof searchProfileCreateSchema
>;
export type SearchProfileUpdateInput = z.infer<
  typeof searchProfileUpdateSchema
>;

export const searchProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  locationName: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  radiusKm: z.number().nullable(),
  priceMin: z.number().int().nullable(),
  priceMax: z.number().int().nullable(),
  rentPeriod: rentPeriodSchema,
  bedroomsMin: z.number().int().nullable(),
  bathroomsMin: z.number().int().nullable(),
  landAreaMin: z.number().int().nullable(),
  buildingAreaMin: z.number().int().nullable(),
  furnished: z.boolean().nullable(),
  includeKeywords: z.array(z.string()),
  excludeKeywords: z.array(z.string()),
  sources: z.array(sourceSchema),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SearchProfile = z.infer<typeof searchProfileSchema>;

export const searchProfileListSchema = z.array(searchProfileSchema);

export const searchProfileIdSchema = z.string().min(8).max(60);
