'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Listing, ShortlistStatus } from '@phf/shared-types';
import { buttonClass } from '../ui/button-styles';
import { CheckIcon, StarIcon, TrashIcon } from '../ui/icons';
import { shortlistStatusOptions } from '../../lib/listing-labels';
import {
  removeListingFavorite,
  setListingFavorite,
} from '../../lib/listings-client';

export function FavoritePanel({ listing }: { listing: Listing }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ShortlistStatus>(
    listing.favorite?.shortlistStatus ?? 'NEW',
  );
  const [note, setNote] = useState(listing.favorite?.note ?? '');

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function addFavorite() {
    setBusy(true);
    setError(null);
    try {
      await setListingFavorite(listing.id, {});
      refresh();
    } catch {
      setError('Gagal menambahkan favorit.');
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await setListingFavorite(listing.id, {
        note: note.trim() === '' ? null : note.trim(),
        shortlistStatus: status,
      });
      setSaved(true);
      refresh();
    } catch {
      setError('Gagal menyimpan favorit.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (
      !window.confirm(
        'Hapus listing ini dari favorit beserta catatan dan status shortlist?',
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await removeListingFavorite(listing.id);
      setNote('');
      setStatus('NEW');
      setSaved(false);
      refresh();
    } catch {
      setError('Gagal menghapus favorit.');
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || pending;

  if (!listing.favorite) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="flex items-center gap-2">
          <StarIcon className="h-4 w-4 text-warning" />
          <h2 className="text-sm font-semibold tracking-tight">Favorit</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Simpan listing ini untuk memberi catatan dan mengubah status
          shortlist.
        </p>
        <button
          type="button"
          onClick={addFavorite}
          disabled={disabled}
          className={buttonClass('primary', 'md', 'mt-4 w-full')}
        >
          <StarIcon className="h-4 w-4" />
          Simpan ke favorit
        </button>
        {error ? (
          <p role="alert" className="mt-2 text-xs text-danger">
            {error}
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StarIcon className="h-4 w-4 fill-current text-warning" />
          <h2 className="text-sm font-semibold tracking-tight">Favorit</h2>
        </div>
        {saved && !pending ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
            <CheckIcon className="h-3.5 w-3.5" />
            Tersimpan
          </span>
        ) : null}
      </div>

      <label
        className="mt-4 block text-sm font-medium"
        htmlFor="shortlistStatus"
      >
        Status shortlist
      </label>
      <select
        id="shortlistStatus"
        value={status}
        onChange={(event) => {
          setStatus(event.target.value as ShortlistStatus);
          setSaved(false);
        }}
        className="mt-1.5 block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
      >
        {shortlistStatusOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label className="mt-4 block text-sm font-medium" htmlFor="favoriteNote">
        Catatan
      </label>
      <textarea
        id="favoriteNote"
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setSaved(false);
        }}
        rows={4}
        maxLength={2000}
        placeholder="Hasil survei, kontak pemilik, hal yang perlu ditanyakan"
        className="mt-1.5 block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10"
      />

      <button
        type="button"
        onClick={save}
        disabled={disabled}
        className={buttonClass('primary', 'md', 'mt-4 w-full')}
      >
        <CheckIcon className="h-4 w-4" />
        Simpan favorit
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={disabled}
        className={buttonClass('danger', 'sm', 'mt-2 w-full')}
      >
        <TrashIcon className="h-3.5 w-3.5" />
        Hapus dari favorit
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
