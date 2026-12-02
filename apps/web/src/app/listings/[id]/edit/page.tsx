import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Listing, Source } from '@phf/shared-types';
import { PageContainer } from '../../../../components/ui/page-container';
import { Alert } from '../../../../components/ui/alert';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { ListingForm } from '../../../../components/listings/listing-form';
import { ApiError, getListing, getSources } from '../../../../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Edit listing',
};

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let listing: Listing;
  let sources: Source[];

  try {
    [listing, sources] = await Promise.all([getListing(id), getSources()]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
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
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            Edit listing
          </h1>
          <div className="mt-6">
            <Alert title="Gagal memuat listing">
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
          href={`/listings/${listing.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke detail listing
        </Link>
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            Listing
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Edit listing
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Perbarui metadata{' '}
            <span className="font-medium">
              {listing.title ?? listing.url ?? 'listing ini'}
            </span>
            . Shortlist dan catatan favorit diubah dari halaman detail.
          </p>
        </div>
        <ListingForm mode="edit" sources={sources} listing={listing} />
      </div>
    </PageContainer>
  );
}
