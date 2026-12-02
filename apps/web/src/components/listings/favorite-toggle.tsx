'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Listing } from '@phf/shared-types';
import { StarIcon } from '../ui/icons';
import {
  removeListingFavorite,
  setListingFavorite,
} from '../../lib/listings-client';

/** Quick favorite toggle used on listing cards. */
export function FavoriteToggle({ listing }: { listing: Listing }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const active = listing.favorite !== null;

  async function toggle() {
    setBusy(true);
    setError(false);
    try {
      if (active) {
        await removeListingFavorite(listing.id);
      } else {
        await setListingFavorite(listing.id, {});
      }
      startTransition(() => router.refresh());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || pending}
      aria-pressed={active}
      aria-label={
        active
          ? `Hapus ${listing.title ?? 'listing ini'} dari favorit`
          : `Simpan ${listing.title ?? 'listing ini'} ke favorit`
      }
      title={error ? 'Gagal menyimpan favorit. Coba lagi.' : undefined}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition ${
        active
          ? 'border-warning/30 bg-warning-soft text-warning'
          : 'border-line bg-surface text-muted hover:bg-surface-muted hover:text-ink'
      }`}
    >
      <StarIcon className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
    </button>
  );
}
