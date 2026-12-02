'use client';

import { useMemo, useState } from 'react';
import type { Listing, ListingStatus } from '@phf/shared-types';
import { ListingCard } from './listing-card';
import { buttonClass } from '../ui/button-styles';
import { SearchIcon, StarIcon } from '../ui/icons';
import { listingStatusOptions } from '../../lib/listing-labels';

type SortOrder = 'newest' | 'oldest' | 'price-asc' | 'price-desc';

const selectClass =
  'h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10';

const controlClass =
  'flex h-11 w-full items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm shadow-sm transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10';

export function ListingsBrowser({ listings }: { listings: Listing[] }) {
  const [query, setQuery] = useState('');
  const [sourceCode, setSourceCode] = useState('all');
  const [status, setStatus] = useState<'all' | 'unverified' | ListingStatus>(
    'all',
  );
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>('newest');

  const sourceOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const listing of listings) {
      seen.set(listing.source.code, listing.source.name);
    }
    return [...seen.entries()].sort((left, right) =>
      left[1].localeCompare(right[1]),
    );
  }, [listings]);

  const visible = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = listings.filter((listing) => {
      if (sourceCode !== 'all' && listing.source.code !== sourceCode) {
        return false;
      }
      if (status === 'unverified' && listing.status !== null) {
        return false;
      }
      if (
        status !== 'all' &&
        status !== 'unverified' &&
        listing.status !== status
      ) {
        return false;
      }
      if (favoritesOnly && listing.favorite === null) {
        return false;
      }
      if (normalizedQuery !== '') {
        const haystack = [
          listing.title,
          listing.locationName,
          listing.description,
          listing.externalId,
          listing.source.name,
        ]
          .filter((value): value is string => value !== null)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });

    return filtered.sort((left, right) => {
      if (sort === 'price-asc' || sort === 'price-desc') {
        if (left.price === null) return 1;
        if (right.price === null) return -1;
        return sort === 'price-asc'
          ? left.price - right.price
          : right.price - left.price;
      }
      const leftTime = new Date(left.firstSeenAt).getTime();
      const rightTime = new Date(right.firstSeenAt).getTime();
      return sort === 'newest' ? rightTime - leftTime : leftTime - rightTime;
    });
  }, [favoritesOnly, listings, query, sort, sourceCode, status]);

  const hasFilter =
    query.trim() !== '' ||
    sourceCode !== 'all' ||
    status !== 'all' ||
    favoritesOnly;

  function reset() {
    setQuery('');
    setSourceCode('all');
    setStatus('all');
    setFavoritesOnly(false);
  }

  return (
    <div>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              Cari listing
            </span>
            <span className={controlClass}>
              <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Judul, lokasi, sumber"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              Sumber
            </span>
            <select
              value={sourceCode}
              onChange={(event) => setSourceCode(event.target.value)}
              className={selectClass}
            >
              <option value="all">Semua sumber</option>
              {sourceOptions.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              Status listing
            </span>
            <select
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value as 'all' | 'unverified' | ListingStatus,
                )
              }
              className={selectClass}
            >
              <option value="all">Semua status</option>
              <option value="unverified">Belum diverifikasi</option>
              {listingStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              Urutkan
            </span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOrder)}
              className={selectClass}
            >
              <option value="newest">Terbaru ditemukan</option>
              <option value="oldest">Terlama ditemukan</option>
              <option value="price-asc">Harga terendah</option>
              <option value="price-desc">Harga tertinggi</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(event) => setFavoritesOnly(event.target.checked)}
              className="h-4 w-4 rounded border-line text-brand focus:ring-brand/30"
            />
            <StarIcon className="h-4 w-4" />
            Favorit saja
          </label>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span>
              {visible.length} dari {listings.length} listing
            </span>
            {hasFilter ? (
              <button
                type="button"
                onClick={reset}
                className={buttonClass('ghost', 'sm')}
              >
                Reset filter
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
          <h2 className="text-lg font-semibold tracking-tight">
            Tidak ada listing yang cocok
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Ubah kata kunci atau filter untuk melihat listing lain.
          </p>
          {hasFilter ? (
            <button
              type="button"
              onClick={reset}
              className={buttonClass('secondary', 'md', 'mt-5')}
            >
              Reset filter
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 xl:grid-cols-2">
          {visible.map((listing) => (
            <li key={listing.id} className="min-w-0">
              <ListingCard listing={listing} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
