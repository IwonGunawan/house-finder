import { z } from 'zod';

export const notificationTypeSchema = z.enum([
  'LISTING_FOUND',
  'PRICE_DROP',
  'PRICE_INCREASE',
  'LISTING_UPDATED',
  'VERIFICATION_NEEDED',
  'POSSIBLE_DUPLICATE',
  'MONITORING_SUCCEEDED',
  'SOURCE_ERROR',
]);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

export const notificationSchema = z.object({
  id: z.string(),
  type: notificationTypeSchema,
  title: z.string(),
  message: z.string(),
  listingId: z.string().nullable(),
  relatedListingId: z.string().nullable(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const notificationListSchema = z.array(notificationSchema);

export const notificationIdSchema = z.string().min(8).max(60);

export const notificationUpdateSchema = z.object({
  read: z.boolean(),
});
export type NotificationUpdateInput = z.infer<typeof notificationUpdateSchema>;

export const monitoringTriggerSchema = z.enum(['SCHEDULED', 'MANUAL']);
export type MonitoringTrigger = z.infer<typeof monitoringTriggerSchema>;

export const monitoringRunStatusSchema = z.enum([
  'RUNNING',
  'SUCCEEDED',
  'PARTIAL',
  'FAILED',
]);
export type MonitoringRunStatus = z.infer<typeof monitoringRunStatusSchema>;

export const monitoringRunErrorSchema = z.object({
  source: z.string().nullable(),
  message: z.string(),
});
export type MonitoringRunError = z.infer<typeof monitoringRunErrorSchema>;

export const monitoringRunSchema = z.object({
  id: z.string(),
  trigger: monitoringTriggerSchema,
  status: monitoringRunStatusSchema,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  listingsChecked: z.number().int().nonnegative(),
  newlyDiscovered: z.number().int().nonnegative(),
  notificationsCreated: z.number().int().nonnegative(),
  errors: z.array(monitoringRunErrorSchema),
});
export type MonitoringRun = z.infer<typeof monitoringRunSchema>;

export const monitoringRunListSchema = z.array(monitoringRunSchema);
