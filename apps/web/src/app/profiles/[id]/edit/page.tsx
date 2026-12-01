import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { SearchProfile, Source } from '@phf/shared-types';
import { PageContainer } from '../../../../components/ui/page-container';
import { Alert } from '../../../../components/ui/alert';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { ProfileForm } from '../../../../components/profiles/profile-form';
import { ApiError, getSearchProfile, getSources } from '../../../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Edit profil',
};

export default async function EditProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let profile: SearchProfile;
  let sources: Source[];

  try {
    [profile, sources] = await Promise.all([
      getSearchProfile(id),
      getSources(),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    return (
      <PageContainer>
        <div className="mx-auto max-w-4xl">
          <Link
            href="/profiles"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Kembali ke profil
          </Link>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            Edit profil
          </h1>
          <div className="mt-6">
            <Alert title="Gagal memuat profil">
              Tidak dapat terhubung ke API. Pastikan proses API berjalan, lalu
              muat ulang halaman.
            </Alert>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="mx-auto max-w-4xl">
        <Link
          href="/profiles"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke profil
        </Link>
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Profil pencarian
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Edit profil
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Perbarui kriteria{' '}
            <span className="font-medium">{profile.name}</span>. Perubahan
            berlaku pada proses monitoring berikutnya.
          </p>
        </div>
        <ProfileForm mode="edit" sources={sources} profile={profile} />
      </div>
    </PageContainer>
  );
}
