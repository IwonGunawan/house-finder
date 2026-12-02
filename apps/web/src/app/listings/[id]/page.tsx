import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Listing } from '@phf/shared-types';
import { PageContainer } from '../../../components/ui/page-container';
import { Alert } from '../../../components/ui/alert';
import { Badge } from '../../../components/ui/badge';
import { buttonClass } from '../../../components/ui/button-styles';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ExternalLinkIcon,
  MapPinIcon,
  StarIcon,
} from '../../../components/ui/icons';
import { FavoritePanel } from '../../../components/listings/favorite-panel';
import { ListingActions } from '../../../components/listings/listing-actions';
import { ApiError, getListing } from '../../../lib/api';
import {
  formatCoordinates,
  formatDate,
  formatListingPrice,
  urlHost,
} from '../../../lib/format';
import {
  listingStatusLabel,
  listingStatusTone,
  shortlistStatusLabel,
} from '../../../lib/listing-labels';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Detail listing',
};

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line/60 py-2.5 last:border-0 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
        {label}
      </dt>
      <dd className="min-w-0 text-sm text-ink">{children}</dd>
    </div>
  );
}

function Spec({
  label,
  value,
}: {
  label: string;
  value: number | null;
  suffix?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted/50 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p
        className={`mt-1 text-sm font-semibold ${
          value === null ? 'font-medium text-muted' : ''
        }`}
      >
        {value === null ? 'Belum diisi' : value}
      </p>
    </div>
  );
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let listing: Listing;

  try {
    listing = await getListing(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    return (
      <PageContainer>
        <Link
          href="/listings"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke listing
        </Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">
          Detail listing
        </h1>
        <div className="mt-6">
          <Alert title="Gagal memuat listing">
            Tidak dapat terhubung ke API. Pastikan proses API berjalan, lalu
            muat ulang halaman.
          </Alert>
        </div>
      </PageContainer>
    );
  }

  const host = urlHost(listing.url);

  return (
    <PageContainer>
      <Link
        href="/listings"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Kembali ke listing
      </Link>

      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-line bg-surface-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              {listing.source.name}
            </span>
            <Badge tone={listingStatusTone(listing.status)}>
              {listingStatusLabel(listing.status)}
            </Badge>
            {listing.favorite ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning ring-1 ring-inset ring-warning/20">
                <StarIcon className="h-3 w-3 fill-current" />
                {shortlistStatusLabel(listing.favorite.shortlistStatus)}
              </span>
            ) : null}
          </div>

          <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            {listing.title ?? 'Listing tanpa judul'}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPinIcon className="h-4 w-4" />
              {listing.locationName ?? 'Lokasi belum diisi'}
            </span>
            {host ? (
              <span className="inline-flex items-center gap-1.5">
                <ExternalLinkIcon className="h-4 w-4" />
                {host}
              </span>
            ) : null}
          </p>
          <p className="mt-4 text-2xl font-semibold tracking-tight">
            {formatListingPrice(listing.price, listing.rentPeriod)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
          {listing.url ? (
            <a
              href={listing.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass('primary', 'md')}
            >
              <ExternalLinkIcon className="h-4 w-4" />
              Buka URL asli
            </a>
          ) : null}
          <ListingActions listing={listing} />
        </div>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-sm font-semibold tracking-tight">Deskripsi</h2>
            {listing.description ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {listing.description}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted">Belum diisi.</p>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-sm font-semibold tracking-tight">
              Spesifikasi
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Spec label="Kamar tidur" value={listing.bedrooms} />
              <Spec label="Kamar mandi" value={listing.bathrooms} />
              <Spec label="Luas tanah" value={listing.landArea} />
              <Spec label="Luas bangunan" value={listing.buildingArea} />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <h2 className="text-sm font-semibold tracking-tight">
              Informasi listing
            </h2>
            <dl className="mt-2">
              <InfoRow label="Sumber">
                {listing.source.name}{' '}
                <span className="font-mono text-xs text-muted">
                  ({listing.source.code})
                </span>
              </InfoRow>
              <InfoRow label="ID eksternal">
                {listing.externalId ?? (
                  <span className="text-muted">Belum diisi</span>
                )}
              </InfoRow>
              <InfoRow label="URL asli">
                {listing.url ? (
                  <a
                    href={listing.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all font-medium text-brand-ink underline decoration-brand/30 underline-offset-2 transition hover:text-brand"
                  >
                    {listing.url}
                  </a>
                ) : (
                  <span className="text-muted">Belum diisi</span>
                )}
              </InfoRow>
              <InfoRow label="Lokasi">
                {listing.locationName ?? (
                  <span className="text-muted">Belum diisi</span>
                )}
              </InfoRow>
              <InfoRow label="Koordinat">
                <span
                  className={
                    listing.latitude === null ? 'text-muted' : undefined
                  }
                >
                  {formatCoordinates(listing.latitude, listing.longitude)}
                </span>
              </InfoRow>
              <InfoRow label="Tanggal publikasi">
                {listing.listedAt ? (
                  formatDate(listing.listedAt)
                ) : (
                  <span className="text-muted">Belum diisi</span>
                )}
              </InfoRow>
              <InfoRow label="Pertama ditemukan">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarIcon className="h-3.5 w-3.5 text-muted" />
                  {formatDate(listing.firstSeenAt)}
                </span>
              </InfoRow>
              <InfoRow label="Terakhir diverifikasi">
                {listing.lastVerifiedAt ? (
                  formatDate(listing.lastVerifiedAt)
                ) : (
                  <span className="text-muted">Belum diverifikasi</span>
                )}
              </InfoRow>
              <InfoRow label="Status listing">
                <Badge tone={listingStatusTone(listing.status)}>
                  {listingStatusLabel(listing.status)}
                </Badge>
              </InfoRow>
            </dl>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <FavoritePanel listing={listing} />
          <section className="rounded-2xl border border-line bg-surface p-5 text-sm shadow-card">
            <h2 className="text-sm font-semibold tracking-tight">
              Catatan data
            </h2>
            <p className="mt-2 leading-relaxed text-muted">
              Nilai yang tidak diketahui disimpan sebagai kosong. Aplikasi tidak
              membuka URL, tidak mengambil isi halaman, dan tidak menganggap
              listing yang tidak terdeteksi sudah disewa.
            </p>
          </section>
        </aside>
      </div>
    </PageContainer>
  );
}
