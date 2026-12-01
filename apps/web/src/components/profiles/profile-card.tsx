import type { ReactNode } from 'react';
import Link from 'next/link';
import type { SearchProfile } from '@phf/shared-types';
import { formatPriceRange } from '@phf/shared-utils';
import { Badge } from '../ui/badge';
import {
  BathIcon,
  BedIcon,
  BuildingIcon,
  MapPinIcon,
  RulerIcon,
} from '../ui/icons';
import { ProfileActions } from './profile-actions';

function Spec({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-muted/60 px-2 py-1 text-xs text-muted">
      {icon}
      {children}
    </span>
  );
}

function Keyword({
  tone,
  children,
}: {
  tone: 'include' | 'exclude';
  children: ReactNode;
}) {
  const classes =
    tone === 'include'
      ? 'bg-brand-soft text-brand-ink'
      : 'bg-danger-soft text-danger';

  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${classes}`}>
      {children}
    </span>
  );
}

export function ProfileCard({ profile }: { profile: SearchProfile }) {
  const location =
    profile.radiusKm === null
      ? profile.locationName
      : `${profile.locationName} · radius ${profile.radiusKm} km`;

  const hasSpecs =
    profile.bedroomsMin !== null ||
    profile.bathroomsMin !== null ||
    profile.landAreaMin !== null ||
    profile.buildingAreaMin !== null ||
    profile.furnished !== null;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold tracking-tight">
            <Link
              href={`/profiles/${profile.id}/edit`}
              className="transition hover:text-brand-ink"
            >
              {profile.name}
            </Link>
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <MapPinIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">{location}</span>
          </p>
        </div>
        <Badge tone={profile.isActive ? 'success' : 'neutral'}>
          {profile.isActive ? 'Aktif' : 'Nonaktif'}
        </Badge>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surface-muted/50 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          Rentang harga
        </p>
        <p className="mt-1 text-lg font-semibold tracking-tight">
          {formatPriceRange(
            profile.priceMin,
            profile.priceMax,
            profile.rentPeriod,
          )}
        </p>
      </div>

      {hasSpecs ? (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {profile.bedroomsMin !== null ? (
            <Spec icon={<BedIcon className="h-3.5 w-3.5" />}>
              {profile.bedroomsMin}+ kamar tidur
            </Spec>
          ) : null}
          {profile.bathroomsMin !== null ? (
            <Spec icon={<BathIcon className="h-3.5 w-3.5" />}>
              {profile.bathroomsMin}+ kamar mandi
            </Spec>
          ) : null}
          {profile.landAreaMin !== null ? (
            <Spec icon={<RulerIcon className="h-3.5 w-3.5" />}>
              tanah &gt;= {profile.landAreaMin} m²
            </Spec>
          ) : null}
          {profile.buildingAreaMin !== null ? (
            <Spec icon={<BuildingIcon className="h-3.5 w-3.5" />}>
              bangunan &gt;= {profile.buildingAreaMin} m²
            </Spec>
          ) : null}
          {profile.furnished !== null ? (
            <Spec icon={<BuildingIcon className="h-3.5 w-3.5" />}>
              {profile.furnished ? 'furnished' : 'unfurnished'}
            </Spec>
          ) : null}
        </div>
      ) : null}

      {profile.includeKeywords.length > 0 ||
      profile.excludeKeywords.length > 0 ? (
        <div className="mt-4 space-y-2">
          {profile.includeKeywords.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Wajib
              </span>
              {profile.includeKeywords.map((keyword) => (
                <Keyword key={keyword} tone="include">
                  {keyword}
                </Keyword>
              ))}
            </div>
          ) : null}
          {profile.excludeKeywords.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Hindari
              </span>
              {profile.excludeKeywords.map((keyword) => (
                <Keyword key={keyword} tone="exclude">
                  {keyword}
                </Keyword>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="font-medium text-ink">Sumber</span>
        {profile.sources.length > 0 ? (
          profile.sources.map((source) => (
            <span
              key={source.code}
              className="rounded-md border border-line bg-surface px-2 py-0.5"
            >
              {source.name}
            </span>
          ))
        ) : (
          <span>Belum dipilih</span>
        )}
      </div>

      <div className="mt-auto pt-4">
        <ProfileActions profile={profile} />
      </div>
    </article>
  );
}
