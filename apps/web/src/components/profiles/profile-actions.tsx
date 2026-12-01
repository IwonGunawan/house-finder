'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { SearchProfile } from '@phf/shared-types';
import { buttonClass } from '../ui/button-styles';
import { PencilIcon, PowerIcon, TrashIcon } from '../ui/icons';
import {
  deleteSearchProfile,
  updateSearchProfile,
} from '../../lib/search-profiles-client';

export function ProfileActions({ profile }: { profile: SearchProfile }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleActive() {
    setBusy(true);
    setError(null);
    try {
      await updateSearchProfile(profile.id, { isActive: !profile.isActive });
      startTransition(() => router.refresh());
    } catch {
      setError('Gagal mengubah status.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Hapus profil "${profile.name}"?`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteSearchProfile(profile.id);
      startTransition(() => router.refresh());
    } catch {
      setError('Gagal menghapus profil.');
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || pending;

  return (
    <div className="border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href={`/profiles/${profile.id}/edit`}
          className={buttonClass('secondary', 'sm')}
        >
          <PencilIcon className="h-3.5 w-3.5" />
          Edit
        </Link>
        <button
          type="button"
          onClick={toggleActive}
          disabled={disabled}
          className={buttonClass('ghost', 'sm')}
        >
          <PowerIcon className="h-3.5 w-3.5" />
          {profile.isActive ? 'Nonaktifkan' : 'Aktifkan'}
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={disabled}
          className={buttonClass('danger', 'sm', 'ml-auto')}
          aria-label={`Hapus profil ${profile.name}`}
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
