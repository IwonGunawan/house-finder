import type { Notification as NotificationRow } from '@phf/database';
import type { Notification } from '@phf/shared-types';

export function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    listingId: row.listingId,
    relatedListingId: row.relatedListingId,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}
