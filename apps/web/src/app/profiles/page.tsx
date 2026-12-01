import Link from 'next/link';
import type { SearchProfile } from '@phf/shared-types';
import { PageContainer } from '../../components/ui/page-container';
import { Alert } from '../../components/ui/alert';
import { buttonClass } from '../../components/ui/button-styles';
import {
  CheckIcon,
  HouseIcon,
  LayersIcon,
  MapPinIcon,
  PlusIcon,
} from '../../components/ui/icons';
import { ProfileCard } from '../../components/profiles/profile-card';
import { getSearchProfiles } from '../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Profil pencarian',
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

export default async function ProfilesPage() {
  let profiles: SearchProfile[] = [];
  let loadError = false;

  try {
    profiles = await getSearchProfiles();
  } catch {
    loadError = true;
  }

  const activeCount = profiles.filter((profile) => profile.isActive).length;
  const sourceCount = new Set(
    profiles.flatMap((profile) => profile.sources.map((source) => source.code)),
  ).size;

  return (
    <PageContainer>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Search profiles
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Profil pencarian
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Atur kriteria rumah yang dicari. Setiap profil menentukan lokasi,
            radius, budget, dan sumber yang akan dipantau.
          </p>
        </div>
        <Link
          href="/profiles/new"
          className={buttonClass('primary', 'md', 'shrink-0')}
        >
          <PlusIcon className="h-4 w-4" />
          Profil baru
        </Link>
      </div>

      {loadError ? (
        <div className="mt-8">
          <Alert title="Gagal memuat profil">
            Tidak dapat terhubung ke API. Pastikan proses API berjalan, lalu
            muat ulang halaman.
          </Alert>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
            <Stat
              icon={<LayersIcon className="h-4 w-4" />}
              label="Total profil"
              value={profiles.length}
            />
            <Stat
              icon={<CheckIcon className="h-4 w-4" />}
              label="Profil aktif"
              value={activeCount}
            />
            <Stat
              icon={<MapPinIcon className="h-4 w-4" />}
              label="Sumber dipantau"
              value={sourceCount}
            />
          </div>

          {profiles.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-16 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-ink">
                <HouseIcon className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">
                Belum ada profil pencarian
              </h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
                Buat profil pertama untuk menentukan lokasi, radius, harga, dan
                sumber yang ingin dipantau.
              </p>
              <Link
                href="/profiles/new"
                className={buttonClass('primary', 'md', 'mt-5')}
              >
                <PlusIcon className="h-4 w-4" />
                Buat profil pertama
              </Link>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4 xl:grid-cols-2">
              {profiles.map((profile) => (
                <li key={profile.id} className="min-w-0">
                  <ProfileCard profile={profile} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageContainer>
  );
}
