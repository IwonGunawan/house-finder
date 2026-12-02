import { Injectable } from '@nestjs/common';
import type { ObservationResult, PriceChangeType } from '@phf/shared-types';
import {
  changedListingFields,
  detectPriceChange,
  matchesAnySearchProfile,
} from '@phf/property-domain';
import type { PriceState } from '@phf/property-domain';
import { formatIdr, rentPeriodLabel } from '@phf/shared-utils';
import { createNotification } from './notifications.js';
import type { NotificationDraft } from './notifications.js';
import { toProfileMatchListing, type ListingState } from './listing-state.js';
import {
  loadActiveProfileCriteria,
  type DatabaseTransaction,
} from './profile-criteria.js';

export type ObservationOrigin =
  'MANUAL_ENTRY' | 'CSV_IMPORT' | 'MANUAL_EDIT' | 'MANUAL_VERIFICATION';

export interface ListingWrite {
  /** Null when the listing is created by this write. */
  before: ListingState | null;
  after: ListingState;
  origin: ObservationOrigin;
  /** Only set for verifications; data entry records no result. */
  result?: ObservationResult;
  observedAt?: Date;
}

/**
 * Records what a listing write changed: price history, the observation audit
 * row, and notifications for relevant changes. Callers pass the transaction in
 * so the listing write and its history are committed or rolled back together.
 */
@Injectable()
export class ListingChangeRecorder {
  async record(tx: DatabaseTransaction, write: ListingWrite): Promise<void> {
    const { before, after } = write;
    const observedAt = write.observedAt ?? new Date();
    const priceChange = detectPriceChange(
      before === null ? null : toPriceState(before),
      toPriceState(after),
    );

    if (priceChange !== null) {
      await tx.listingPriceHistory.create({
        data: {
          listingId: after.id,
          price: after.price,
          rentPeriod: after.rentPeriod,
          changeType: priceChange,
          previousPrice: before?.price ?? null,
          previousRentPeriod: before?.rentPeriod ?? null,
          observedAt,
        },
      });
    }

    await tx.listingObservation.create({
      data: {
        listingId: after.id,
        origin: write.origin,
        result: write.result ?? null,
        observedAt,
      },
    });

    if (before === null) {
      return;
    }

    const drafts = describeChanges(
      before,
      after,
      priceChange,
      changedListingFields(before, after),
    );
    if (drafts.length === 0) {
      return;
    }

    const profiles = await loadActiveProfileCriteria(tx);
    if (!matchesAnySearchProfile(toProfileMatchListing(after), profiles)) {
      return;
    }
    for (const draft of drafts) {
      await createNotification(tx, { ...draft, listingId: after.id });
    }
  }
}

function toPriceState(state: ListingState): PriceState {
  return { price: state.price, rentPeriod: state.rentPeriod };
}

function describeChanges(
  before: ListingState,
  after: ListingState,
  priceChange: PriceChangeType | null,
  infoLabels: string[],
): Omit<NotificationDraft, 'listingId'>[] {
  const drafts: Omit<NotificationDraft, 'listingId'>[] = [];
  const priceText = (state: ListingState) =>
    state.price === null
      ? 'tidak tersedia'
      : [
          formatIdr(state.price),
          state.rentPeriod ? rentPeriodLabel(state.rentPeriod) : null,
        ]
          .filter(Boolean)
          .join(' ');

  if (priceChange === 'DECREASE') {
    drafts.push({
      type: 'PRICE_DROP',
      title: 'Harga turun',
      message: `Harga turun dari ${priceText(before)} menjadi ${priceText(after)}.`,
    });
  } else if (priceChange === 'INCREASE') {
    drafts.push({
      type: 'PRICE_INCREASE',
      title: 'Harga naik',
      message: `Harga naik dari ${priceText(before)} menjadi ${priceText(after)}.`,
    });
  } else if (priceChange !== null) {
    drafts.push({
      type: 'LISTING_UPDATED',
      title: 'Informasi harga berubah',
      message: `Harga sebelumnya ${priceText(before)}, sekarang ${priceText(after)}.`,
    });
  }

  if (infoLabels.length > 0) {
    drafts.push({
      type: 'LISTING_UPDATED',
      title: 'Informasi listing berubah',
      message: `Yang berubah: ${infoLabels.join(', ')}.`,
    });
  }

  return drafts;
}
