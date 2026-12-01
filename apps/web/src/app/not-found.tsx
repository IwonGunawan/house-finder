import Link from 'next/link';
import { PageContainer } from '../components/ui/page-container';
import { buttonClass } from '../components/ui/button-styles';
import { HouseIcon } from '../components/ui/icons';

export default function NotFound() {
  return (
    <PageContainer>
      <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center sm:py-24">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-soft text-brand-ink">
          <HouseIcon className="h-8 w-8" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          Error 404
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Alamat yang Anda buka tidak tersedia atau profil sudah dihapus.
        </p>
        <Link href="/profiles" className={buttonClass('primary', 'md', 'mt-6')}>
          Kembali ke profil pencarian
        </Link>
      </div>
    </PageContainer>
  );
}
