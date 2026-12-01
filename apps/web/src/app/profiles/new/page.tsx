import Link from 'next/link';
import { PageContainer } from '../../../components/ui/page-container';
import { Alert } from '../../../components/ui/alert';
import { ArrowLeftIcon } from '../../../components/ui/icons';
import { ProfileForm } from '../../../components/profiles/profile-form';
import { getSources } from '../../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Profil baru',
};

export default async function NewProfilePage() {
  let sources;

  try {
    sources = await getSources();
  } catch {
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
            Profil baru
          </h1>
          <div className="mt-6">
            <Alert title="Gagal memuat daftar sumber">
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
            Profil baru
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Semua filter bersifat opsional kecuali nama profil dan nama lokasi.
            Profil bisa diubah kapan saja.
          </p>
        </div>
        <ProfileForm mode="create" sources={sources} />
      </div>
    </PageContainer>
  );
}
