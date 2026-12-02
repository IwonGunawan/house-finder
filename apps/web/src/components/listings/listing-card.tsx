import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Listing } from '@phf/shared-types';
import { Badge } from '../ui/badge';
import {
  BathIcon,
  BedIcon,
  BuildingIcon,
  CalendarIcon,
  MapPinIcon,
  RulerIcon,
} from '../ui/icons';
import { formatDate, formatListingPrice, urlHost } from '../../lib/format';
import {
  listingStatusLabel,
  listingStatusTone,
  shortlistStatusLabel,
} from '../../lib/listing-labels';
import { FavoriteToggle } from './favorite-toggle';

function Spec({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-muted/60 px-2 py-1 text-xs text-muted">
      {icon}
      {children}
    </span>
  );
}

export function ListingCard({ listing }: { listing: Listing }) {
  const host = urlHost(listing.url);
  const hasSpecs =
    listing.bedrooms !== null ||
    listing.bathrooms !== null ||
    listing.landArea !== null ||
    listing.buildingArea !== null;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="rounded-md border border-line bg-surface-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            {listing.source.name}
          </span>
          <Badge tone={listingStatusTone(listing.status)}>
            {listingStatusLabel(listing.status)}
          </Badge>
        </div>
        <FavoriteToggle listing={listing} />
      </div>

      <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight">
        <Link
          href={`/listings/${listing.id}`}
          className="transition hover:text-brand-ink"
        >
          {listing.title ?? 'Listing tanpa judul'}
        </Link>
      </h2>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
        <MapPinIcon className="h-4 w-4 shrink-0" />
        <span className="truncate">
          {listing.locationName ?? 'Lokasi belum diisi'}
        </span>
      </p>

      <div className="mt-4 rounded-xl border border-line bg-surface-muted/50 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          Harga sewa
        </p>
        <p
          className={`mt-1 text-lg font-semibold tracking-tight ${
            listing.price === null ? 'text-sm font-medium text-muted' : ''
          }`}
        >
          {formatListingPrice(listing.price, listing.rentPeriod)}
        </p>
      </div>

      {hasSpecs ? (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {listing.bedrooms !== null ? (
            <Spec icon={<BedIcon className="h-3.5 w-3.5" />}>
              {listing.bedrooms} kamar tidur
            </Spec>
          ) : null}
          {listing.bathrooms !== null ? (
            <Spec icon={<BathIcon className="h-3.5 w-3.5" />}>
              {listing.bathrooms} kamar mandi
            </Spec>
          ) : null}
          {listing.landArea !== null ? (
            <Spec icon={<RulerIcon className="h-3.5 w-3.5" />}>
              tanah {listing.landArea} m²
            </Spec>
          ) : null}
          {listing.buildingArea !== null ? (
            <Spec icon={<BuildingIcon className="h-3.5 w-3.5" />}>
              bangunan {listing.buildingArea} m²
            </Spec>
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CalendarIcon className="h-3.5 w-3.5" />
          Ditemukan {formatDate(listing.firstSeenAt)}
        </span>
        <span className="inline-flex items-center gap-2">
          {listing.favorite ? (
            <span className="rounded-md bg-warning-soft px-2 py-0.5 font-medium text-warning">
              {shortlistStatusLabel(listing.favorite.shortlistStatus)}
            </span>
          ) : null}
          <Link
            href={`/listings/${listing.id}`}
            className="font-medium text-brand-ink transition hover:text-brand"
          >
            Detail{host ? ` · ${host}` : ''}
          </Link>
        </span>
      </div>
    </article>
  );
}
