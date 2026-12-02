'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type {
  ApiIssue,
  Listing,
  ListingCreateInput,
  ListingUpdateInput,
  Source,
} from '@phf/shared-types';
import { buttonClass } from '../ui/button-styles';
import { CheckIcon } from '../ui/icons';
import {
  Field,
  FormError,
  FormIssues,
  FormSection,
  controlClass,
} from '../ui/form';
import { ApiRequestError } from '../../lib/api-client';
import {
  formDataToListingInput,
  validateListingForm,
  type ListingFormMode,
} from '../../lib/listing-form';
import { createListing, updateListing } from '../../lib/listings-client';
import {
  listingStatusOptions,
  shortlistStatusLabel,
} from '../../lib/listing-labels';

function dateValue(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

export function ListingForm({
  mode,
  sources,
  listing,
}: {
  mode: ListingFormMode;
  sources: Source[];
  listing?: Listing;
}) {
  const router = useRouter();
  const [issues, setIssues] = useState<ApiIssue[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const validation = validateListingForm(
      mode,
      formDataToListingInput(new FormData(event.currentTarget)),
      listing,
    );
    setIssues(validation.issues);
    if (!validation.input) {
      return;
    }

    setBusy(true);
    try {
      const saved =
        mode === 'create'
          ? await createListing(validation.input as ListingCreateInput)
          : await updateListing(
              listing?.id ?? '',
              validation.input as ListingUpdateInput,
            );
      router.push(`/listings/${saved.id}`);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setIssues(error.issues);
      } else {
        setSubmitError('Gagal menyimpan listing. Coba lagi.');
      }
      setBusy(false);
    }
  }

  const cancelHref = listing ? `/listings/${listing.id}` : '/listings';

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      {issues.length > 0 ? (
        <FormIssues title="Listing belum bisa disimpan" issues={issues} />
      ) : null}
      {submitError ? <FormError message={submitError} /> : null}

      <FormSection
        step="01"
        title="Sumber dan identitas"
        description="Simpan URL asli listing. Aplikasi tidak membuka atau mengambil isi halaman."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sumber" htmlFor="sourceCode">
            <select
              id="sourceCode"
              name="sourceCode"
              defaultValue={listing?.source.code ?? sources[0]?.code ?? ''}
              className={controlClass}
              required
            >
              {sources.map((source) => (
                <option key={source.code} value={source.code}>
                  {source.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="ID eksternal" htmlFor="externalId" hint="Opsional.">
            <input
              id="externalId"
              name="externalId"
              defaultValue={listing?.externalId ?? ''}
              className={controlClass}
              maxLength={200}
              placeholder="ID listing di platform"
            />
          </Field>
        </div>

        <Field label="Judul listing" htmlFor="title">
          <input
            id="title"
            name="title"
            defaultValue={listing?.title ?? ''}
            className={controlClass}
            maxLength={200}
            placeholder="Contoh: Rumah 3 kamar di Kebayoran Baru"
          />
        </Field>

        <Field
          label="URL listing"
          htmlFor="url"
          hint="Harus berupa alamat http atau https."
        >
          <input
            id="url"
            name="url"
            type="url"
            defaultValue={listing?.url ?? ''}
            className={controlClass}
            maxLength={2048}
            placeholder="https://..."
          />
        </Field>

        <Field label="Deskripsi" htmlFor="description">
          <textarea
            id="description"
            name="description"
            defaultValue={listing?.description ?? ''}
            className={`${controlClass} min-h-24`}
            maxLength={5000}
            rows={3}
            placeholder="Catatan atau deskripsi dari sumber"
          />
        </Field>
        <p className="text-xs leading-relaxed text-muted">
          Isi minimal judul atau URL. Kosongkan kolom yang tidak diketahui;
          jangan menebak nilai.
        </p>
      </FormSection>

      <FormSection
        step="02"
        title="Harga sewa"
        description="Harga dalam rupiah sesuai periode yang tertulis di sumber."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Harga sewa (Rp)" htmlFor="price">
            <input
              id="price"
              name="price"
              type="number"
              min={0}
              max={2_000_000_000}
              step={1}
              defaultValue={listing?.price ?? ''}
              className={controlClass}
              placeholder="5000000"
            />
          </Field>

          <Field label="Periode sewa" htmlFor="rentPeriod">
            <select
              id="rentPeriod"
              name="rentPeriod"
              defaultValue={listing?.rentPeriod ?? ''}
              className={controlClass}
            >
              <option value="">Belum diketahui</option>
              <option value="MONTHLY">Bulanan</option>
              <option value="YEARLY">Tahunan</option>
            </select>
          </Field>
        </div>
      </FormSection>

      <FormSection
        step="03"
        title="Lokasi"
        description="Koordinat hanya diisi jika sumber mencantumkannya."
      >
        <Field label="Nama lokasi" htmlFor="locationName">
          <input
            id="locationName"
            name="locationName"
            defaultValue={listing?.locationName ?? ''}
            className={controlClass}
            maxLength={120}
            placeholder="Kecamatan, kota"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Latitude" htmlFor="latitude">
            <input
              id="latitude"
              name="latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              defaultValue={listing?.latitude ?? ''}
              className={controlClass}
              placeholder="-6.2415"
            />
          </Field>
          <Field label="Longitude" htmlFor="longitude">
            <input
              id="longitude"
              name="longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              defaultValue={listing?.longitude ?? ''}
              className={controlClass}
              placeholder="106.7996"
            />
          </Field>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Latitude dan longitude harus diisi bersama.
        </p>
      </FormSection>

      <FormSection step="04" title="Spesifikasi rumah">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kamar tidur" htmlFor="bedrooms">
            <input
              id="bedrooms"
              name="bedrooms"
              type="number"
              min={0}
              max={20}
              step={1}
              defaultValue={listing?.bedrooms ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Kamar mandi" htmlFor="bathrooms">
            <input
              id="bathrooms"
              name="bathrooms"
              type="number"
              min={0}
              max={20}
              step={1}
              defaultValue={listing?.bathrooms ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Luas tanah (m²)" htmlFor="landArea">
            <input
              id="landArea"
              name="landArea"
              type="number"
              min={0}
              max={100_000}
              step={1}
              defaultValue={listing?.landArea ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Luas bangunan (m²)" htmlFor="buildingArea">
            <input
              id="buildingArea"
              name="buildingArea"
              type="number"
              min={0}
              max={100_000}
              step={1}
              defaultValue={listing?.buildingArea ?? ''}
              className={controlClass}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        step="05"
        title="Tanggal dan status"
        description="Status verifikasi hanya diisi jika sumber menyatakannya."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Tanggal publikasi"
            htmlFor="listedAt"
            hint="Kosongkan jika tanggal tidak tersedia."
          >
            <input
              id="listedAt"
              name="listedAt"
              type="date"
              defaultValue={dateValue(listing?.listedAt)}
              className={controlClass}
            />
          </Field>

          <Field label="Status listing" htmlFor="status">
            <select
              id="status"
              name="status"
              defaultValue={listing?.status ?? ''}
              className={controlClass}
            >
              <option value="">Belum diverifikasi</option>
              {listingStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {listing ? (
          <div className="rounded-xl border border-line bg-surface-muted/50 px-4 py-3 text-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Status shortlist
            </p>
            <p className="mt-1 font-medium">
              {listing.favorite
                ? shortlistStatusLabel(listing.favorite.shortlistStatus)
                : 'Bukan favorit'}
            </p>
            <p className="mt-1 text-xs text-muted">
              Shortlist diubah dari halaman detail listing.
            </p>
          </div>
        ) : null}
      </FormSection>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href={cancelHref}
          className={buttonClass('secondary', 'md', 'sm:mr-auto')}
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={busy}
          className={buttonClass('primary', 'md')}
        >
          <CheckIcon className="h-4 w-4" />
          {busy ? 'Menyimpan...' : 'Simpan listing'}
        </button>
      </div>
    </form>
  );
}
