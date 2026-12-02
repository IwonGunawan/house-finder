'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Listing } from '@phf/shared-types';
import { buttonClass } from '../ui/button-styles';
import { PencilIcon, TrashIcon } from '../ui/icons';
import { deleteListing } from '../../lib/listings-client';

export function ListingActions({ listing }: { listing: Listing }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (
      !window.confirm(
        `Hapus listing "${listing.title ?? listing.url ?? listing.id}"? Tindakan ini tidak bisa dibatalkan.`,
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteListing(listing.id);
      router.push('/listings');
      router.refresh();
    } catch {
      setError('Gagal menghapus listing.');
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/listings/${listing.id}/edit`}
          className={buttonClass('secondary', 'sm')}
        >
          <PencilIcon className="h-3.5 w-3.5" />
          Edit
        </Link>
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          className={buttonClass('danger', 'sm')}
        >
          <TrashIcon className="h-3.5 w-3.5" />
          Hapus
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
