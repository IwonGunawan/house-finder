import Link from 'next/link';
import { PageContainer } from '../../../components/ui/page-container';
import { ArrowLeftIcon, ShieldIcon } from '../../../components/ui/icons';
import { CsvImportForm } from '../../../components/listings/csv-import-form';

export const metadata = {
  title: 'Impor CSV',
};

export default function ImportListingsPage() {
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
            Impor CSV
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Impor listing dari CSV yang Anda siapkan sendiri. Baris valid tetap
            disimpan meskipun baris lain gagal.
          </p>
        </div>

        <div className="mt-5 flex gap-3 rounded-2xl border border-line bg-surface p-4 text-sm text-muted shadow-card">
          <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-ink" />
          <p className="leading-relaxed">
            CSV diproses secara lokal dan tidak dikirim ke layanan scraping.
            Pastikan Anda berhak menggunakan datanya.
          </p>
        </div>

        <CsvImportForm />
      </div>
    </PageContainer>
  );
}
