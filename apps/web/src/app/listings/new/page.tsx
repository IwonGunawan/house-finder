import Link from 'next/link';
import type { Source } from '@phf/shared-types';
import { PageContainer } from '../../../components/ui/page-container';
import { Alert } from '../../../components/ui/alert';
import { ArrowLeftIcon } from '../../../components/ui/icons';
import { ListingForm } from '../../../components/listings/listing-form';
import { getSources } from '../../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Listing baru',
};

export default async function NewListingPage() {
  let sources: Source[];

  try {
    sources = await getSources();
  } catch {
    return (
      <PageContainer>
        <div className="mx-auto max-w-4xl">
          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Kembali ke listing
          </Link>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            Listing baru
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
          href="/listings"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke listing
        </Link>
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Listing
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Tambah listing
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Simpan URL listing atau lengkapi metadata yang Anda ketahui. Tidak
            ada data yang diambil otomatis dari platform.
          </p>
        </div>
        <ListingForm mode="create" sources={sources} />
      </div>
    </PageContainer>
  );
}
