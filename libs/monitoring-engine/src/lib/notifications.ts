import type { NotificationType } from '@phf/shared-types';
import type { DatabaseTransaction } from './profile-criteria.js';

export interface NotificationDraft {
  type: NotificationType;
  title: string;
  message: string;
  listingId?: string;
  relatedListingId?: string;
}

export async function createNotification(
  tx: DatabaseTransaction,
  draft: NotificationDraft,
): Promise<void> {
  await tx.notification.create({
    data: {
      type: draft.type,
      title: draft.title,
      message: draft.message,
      listingId: draft.listingId ?? null,
      relatedListingId: draft.relatedListingId ?? null,
    },
  });
}
