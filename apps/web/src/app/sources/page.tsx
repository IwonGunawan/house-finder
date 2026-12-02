import type { Source } from '@phf/shared-types';
import { PageContainer } from '../../components/ui/page-container';
import { Alert } from '../../components/ui/alert';
import { SourceSettings } from '../../components/sources/source-settings';
import { getSources } from '../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Sumber',
};

export default async function SourcesPage() {
  let sources: Source[] = [];
  let loadError = false;

  try {
    sources = await getSources();
  } catch {
    loadError = true;
  }

  return (
    <PageContainer>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
          Sumber
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
          Integrasi platform
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Tentukan status integrasi tiap platform. Status ini mencatat apakah
          jalur otomatis sudah ditinjau dan diizinkan; bukan izin untuk
          mengabaikan ketentuan platform.
        </p>
      </div>

      {loadError ? (
        <div className="mt-8">
          <Alert title="Gagal memuat sumber">
            Tidak dapat terhubung ke API. Pastikan proses API berjalan, lalu
            muat ulang halaman.
          </Alert>
        </div>
      ) : (
        <SourceSettings sources={sources} />
      )}
    </PageContainer>
  );
}
