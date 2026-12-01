'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type {
  ApiIssue,
  SearchProfile,
  SearchProfileCreateInput,
  SearchProfileUpdateInput,
  Source,
} from '@phf/shared-types';
import { buttonClass } from '../ui/button-styles';
import { AlertIcon, CheckIcon } from '../ui/icons';
import {
  formDataToProfileInput,
  validateProfileForm,
  type ProfileFormMode,
} from '../../lib/profile-form';
import {
  ProfileApiError,
  createSearchProfile,
  updateSearchProfile,
} from '../../lib/search-profiles-client';

const controlClass =
  'mt-1.5 block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:opacity-60';

const labelClass = 'block text-sm font-medium text-ink';
const hintClass = 'mt-1 text-xs leading-relaxed text-muted';

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

function FormSection({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-[11px] font-semibold text-brand-ink">
          {step}
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function IssueList({ issues }: { issues: ApiIssue[] }) {
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {issues.map((issue, index) => (
        <li key={`${issue.path}-${index}`} className="flex gap-2">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
          <span>
            {issue.path ? (
              <strong className="font-semibold">{issue.path}: </strong>
            ) : null}
            {issue.message}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ProfileForm({
  mode,
  sources,
  profile,
}: {
  mode: ProfileFormMode;
  sources: Source[];
  profile?: SearchProfile;
}) {
  const router = useRouter();
  const [issues, setIssues] = useState<ApiIssue[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedSources = new Set(
    profile?.sources.map((source) => source.code) ?? sources.map((s) => s.code),
  );

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = formDataToProfileInput(new FormData(event.currentTarget));
    const validation = validateProfileForm(mode, raw, profile);

    if (!validation.input) {
      setIssues(validation.issues);
      return;
    }

    setIssues([]);
    setSubmitError(null);
    setBusy(true);
    try {
      if (mode === 'create') {
        await createSearchProfile(validation.input as SearchProfileCreateInput);
      } else if (profile) {
        await updateSearchProfile(
          profile.id,
          validation.input as SearchProfileUpdateInput,
        );
      }
      router.push('/profiles');
      router.refresh();
    } catch (error) {
      if (error instanceof ProfileApiError) {
        setIssues(error.issues);
      } else {
        setSubmitError('Tidak dapat menyimpan profil. Periksa koneksi ke API.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-8 space-y-4" onSubmit={onSubmit} noValidate>
      {issues.length > 0 ? (
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-danger/25 bg-danger-soft p-4 text-danger"
        >
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">Data belum bisa disimpan</p>
            <IssueList issues={issues} />
          </div>
        </div>
      ) : null}
      {submitError ? (
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-danger/25 bg-danger-soft p-4 text-sm text-danger"
        >
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{submitError}</p>
        </div>
      ) : null}

      <FormSection
        step="01"
        title="Identitas profil"
        description="Nama ini hanya muncul di dashboard Anda."
      >
        <Field label="Nama profil" htmlFor="name">
          <input
            id="name"
            name="name"
            required
            maxLength={100}
            placeholder="Contoh: Rumah Jaksel dekat MRT"
            defaultValue={profile?.name ?? ''}
            className={controlClass}
          />
        </Field>
        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-surface-muted/40 p-4 transition hover:border-brand/30">
          <span>
            <span className="block text-sm font-medium text-ink">
              Profil aktif
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              Profil nonaktif tidak diproses oleh monitoring harian.
            </span>
          </span>
          <input
            id="isActive"
            type="checkbox"
            name="isActive"
            defaultChecked={profile?.isActive ?? true}
            className="mt-0.5 h-5 w-5 shrink-0 rounded accent-brand"
          />
        </label>
      </FormSection>

      <FormSection
        step="02"
        title="Lokasi dan radius"
        description="Isi nama lokasi. Koordinat dan radius opsional, tetapi harus diisi bersama."
      >
        <Field label="Nama lokasi" htmlFor="locationName">
          <input
            id="locationName"
            name="locationName"
            required
            maxLength={120}
            placeholder="Contoh: Kebayoran Baru, Jakarta Selatan"
            defaultValue={profile?.locationName ?? ''}
            className={controlClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Latitude" htmlFor="latitude" hint="Contoh: -6.2415">
            <input
              id="latitude"
              name="latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              placeholder="-6.2415"
              defaultValue={profile?.latitude ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Longitude" htmlFor="longitude" hint="Contoh: 106.7996">
            <input
              id="longitude"
              name="longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              placeholder="106.7996"
              defaultValue={profile?.longitude ?? ''}
              className={controlClass}
            />
          </Field>
        </div>
        <Field
          label="Radius (km)"
          htmlFor="radiusKm"
          hint="Butuh latitude dan longitude."
        >
          <input
            id="radiusKm"
            name="radiusKm"
            type="number"
            step="0.5"
            min={0.1}
            max={100}
            placeholder="5"
            defaultValue={profile?.radiusKm ?? ''}
            className={controlClass}
          />
        </Field>
      </FormSection>

      <FormSection
        step="03"
        title="Harga"
        description="Tentukan rentang budget dan periode sewa."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Harga minimum (Rp)" htmlFor="priceMin">
            <input
              id="priceMin"
              name="priceMin"
              type="number"
              step={100_000}
              min={0}
              placeholder="5000000"
              defaultValue={profile?.priceMin ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Harga maksimum (Rp)" htmlFor="priceMax">
            <input
              id="priceMax"
              name="priceMax"
              type="number"
              step={100_000}
              min={0}
              placeholder="15000000"
              defaultValue={profile?.priceMax ?? ''}
              className={controlClass}
            />
          </Field>
        </div>
        <Field label="Periode sewa" htmlFor="rentPeriod">
          <select
            id="rentPeriod"
            name="rentPeriod"
            defaultValue={profile?.rentPeriod ?? 'MONTHLY'}
            className={controlClass}
          >
            <option value="MONTHLY">Bulanan</option>
            <option value="YEARLY">Tahunan</option>
          </select>
        </Field>
      </FormSection>

      <FormSection
        step="04"
        title="Spesifikasi rumah"
        description="Kosongkan field yang tidak ingin dibatasi."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kamar tidur minimum" htmlFor="bedroomsMin">
            <input
              id="bedroomsMin"
              name="bedroomsMin"
              type="number"
              min={0}
              max={20}
              placeholder="3"
              defaultValue={profile?.bedroomsMin ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Kamar mandi minimum" htmlFor="bathroomsMin">
            <input
              id="bathroomsMin"
              name="bathroomsMin"
              type="number"
              min={0}
              max={20}
              placeholder="2"
              defaultValue={profile?.bathroomsMin ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Luas tanah minimum (m²)" htmlFor="landAreaMin">
            <input
              id="landAreaMin"
              name="landAreaMin"
              type="number"
              min={0}
              placeholder="120"
              defaultValue={profile?.landAreaMin ?? ''}
              className={controlClass}
            />
          </Field>
          <Field label="Luas bangunan minimum (m²)" htmlFor="buildingAreaMin">
            <input
              id="buildingAreaMin"
              name="buildingAreaMin"
              type="number"
              min={0}
              placeholder="90"
              defaultValue={profile?.buildingAreaMin ?? ''}
              className={controlClass}
            />
          </Field>
        </div>
        <Field label="Furnished" htmlFor="furnished">
          <select
            id="furnished"
            name="furnished"
            defaultValue={
              profile?.furnished === true
                ? 'true'
                : profile?.furnished === false
                  ? 'false'
                  : ''
            }
            className={controlClass}
          >
            <option value="">Tidak dibatasi</option>
            <option value="true">Furnished</option>
            <option value="false">Unfurnished</option>
          </select>
        </Field>
      </FormSection>

      <FormSection
        step="05"
        title="Keyword"
        description="Pisahkan beberapa keyword dengan koma. Pencocokan dilakukan saat monitoring."
      >
        <Field
          label="Wajib ada"
          htmlFor="includeKeywords"
          hint="Contoh: kolam, garasi, dekat mrt"
        >
          <input
            id="includeKeywords"
            name="includeKeywords"
            placeholder="kolam, garasi"
            defaultValue={profile?.includeKeywords.join(', ') ?? ''}
            className={controlClass}
          />
        </Field>
        <Field
          label="Hindari"
          htmlFor="excludeKeywords"
          hint="Contoh: apartemen, kos, tanpa dapur"
        >
          <input
            id="excludeKeywords"
            name="excludeKeywords"
            placeholder="apartemen, kos"
            defaultValue={profile?.excludeKeywords.join(', ') ?? ''}
            className={controlClass}
          />
        </Field>
      </FormSection>

      <FormSection
        step="06"
        title="Sumber"
        description="Platform yang ingin dimonitor untuk profil ini."
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {sources.map((source) => (
            <label
              key={source.code}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-sm transition hover:border-brand/40 hover:bg-brand-soft/40 has-[:checked]:border-brand/50 has-[:checked]:bg-brand-soft/60"
            >
              <input
                type="checkbox"
                name="sourceCodes"
                value={source.code}
                defaultChecked={selectedSources.has(source.code)}
                className="h-4 w-4 shrink-0 rounded accent-brand"
              />
              <span className="font-medium">{source.name}</span>
            </label>
          ))}
        </div>
      </FormSection>

      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-xs leading-relaxed text-muted sm:block">
          Perubahan tersimpan setelah menekan tombol simpan.
        </p>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Link
            href="/profiles"
            className={buttonClass('secondary', 'md', 'flex-1 sm:flex-none')}
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={busy}
            className={buttonClass('primary', 'md', 'flex-1 sm:flex-none')}
          >
            {busy ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
            ) : (
              <CheckIcon className="h-4 w-4" />
            )}
            {busy ? 'Menyimpan...' : 'Simpan profil'}
          </button>
        </div>
      </div>
    </form>
  );
}
