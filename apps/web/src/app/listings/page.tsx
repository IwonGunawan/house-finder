import Link from 'next/link';
import type { Listing } from '@phf/shared-types';
import { PageContainer } from '../../components/ui/page-container';
import { Alert } from '../../components/ui/alert';
import { buttonClass } from '../../components/ui/button-styles';
import {
  HouseIcon,
  PlusIcon,
  StarIcon,
  UploadIcon,
  LayersIcon,
} from '../../components/ui/icons';
import { ListingsBrowser } from '../../components/listings/listings-browser';
import { getListings } from '../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Listing',
};

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 shadow-card sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-muted text-muted sm:h-9 sm:w-9 sm:rounded-xl">
        {icon}
      </span>
      <div>
        <p className="text-[11px] font-medium leading-tight text-muted sm:text-xs">
          {label}
        </p>
        <p className="mt-0.5 text-lg font-semibold leading-tight tracking-tight">
          {value}
        </p>
      </div>
    </div>
  );
}

export default async function ListingsPage() {
  let listings: Listing[] = [];
  let loadError = false;

  try {
    listings = await getListings();
  } catch {
    loadError = true;
  }

  const favoriteCount = listings.filter(
    (listing) => listing.favorite !== null,
  ).length;
  const sourceCount = new Set(listings.map((listing) => listing.source.code))
    .size;

  return (
    <PageContainer>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Listing
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Daftar rumah
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Simpan listing dari URL, metadata manual, atau CSV. Data yang tidak
            diketahui tetap kosong, tidak ditebak.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/listings/import"
            className={buttonClass('secondary', 'md', 'shrink-0')}
          >
            <UploadIcon className="h-4 w-4" />
            Impor CSV
          </Link>
          <Link
            href="/listings/new"
            className={buttonClass('primary', 'md', 'shrink-0')}
          >
            <PlusIcon className="h-4 w-4" />
            Tambah listing
          </Link>
        </div>
      </div>

      {loadError ? (
        <div className="mt-8">
          <Alert title="Gagal memuat listing">
            Tidak dapat terhubung ke API. Pastikan proses API berjalan, lalu
            muat ulang halaman.
          </Alert>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
            <Stat
              icon={<HouseIcon className="h-4 w-4" />}
              label="Total listing"
              value={listings.length}
            />
            <Stat
              icon={<StarIcon className="h-4 w-4" />}
              label="Favorit"
              value={favoriteCount}
            />
            <Stat
              icon={<LayersIcon className="h-4 w-4" />}
              label="Sumber terpakai"
              value={sourceCount}
            />
          </div>

          {listings.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-16 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-ink">
                <HouseIcon className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">
                Belum ada listing
              </h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                Tambahkan listing pertama dengan URL, isi metadata secara
                manual, atau impor CSV yang Anda siapkan sendiri.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link
                  href="/listings/new"
                  className={buttonClass('primary', 'md')}
                >
                  <PlusIcon className="h-4 w-4" />
                  Tambah listing
                </Link>
                <Link
                  href="/listings/import"
                  className={buttonClass('secondary', 'md')}
                >
                  <UploadIcon className="h-4 w-4" />
                  Impor CSV
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <ListingsBrowser listings={listings} />
            </div>
          )}
        </>
      )}
    </PageContainer>
  );
}
