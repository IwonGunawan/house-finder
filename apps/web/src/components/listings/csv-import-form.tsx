'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ApiIssue, ListingImportResult } from '@phf/shared-types';
import { buttonClass } from '../ui/button-styles';
import { Field, FormError, FormIssues, controlClass } from '../ui/form';
import { CheckIcon, UploadIcon } from '../ui/icons';
import { ApiRequestError } from '../../lib/api-client';
import { importListings } from '../../lib/listings-client';

const template = `source,title,url,price,rentPeriod,locationName,latitude,longitude,bedrooms,bathrooms,landArea,buildingArea,listedAt,status
olx,Rumah 3 kamar,https://www.olx.co.id/item/contoh,5000000,bulanan,Kebayoran Baru,-6.2415,106.7996,3,2,120,90,2026-11-30,ACTIVE`;

export function CsvImportForm() {
  const router = useRouter();
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<ListingImportResult | null>(null);
  const [issues, setIssues] = useState<ApiIssue[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) {
      return;
    }
    if (file.size > 1_000_000) {
      setError('Berkas CSV maksimal 1 MB.');
      return;
    }
    setError(null);
    setResult(null);
    setFileName(file.name);
    setCsv(await file.text());
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIssues([]);
    setResult(null);

    if (csv.trim() === '') {
      setError('Isi CSV masih kosong.');
      return;
    }
    if (csv.length > 1_000_000) {
      setError('CSV terlalu besar (maksimal 1 MB).');
      return;
    }

    setBusy(true);
    try {
      const imported = await importListings(csv);
      setResult(imported);
      if (imported.imported > 0) {
        router.refresh();
      }
    } catch (caught) {
      if (caught instanceof ApiRequestError) {
        setIssues(caught.issues);
      } else {
        setError('Gagal mengimpor CSV. Coba lagi.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      {issues.length > 0 ? (
        <FormIssues title="CSV belum bisa diimpor" issues={issues} />
      ) : null}
      {error ? <FormError message={error} /> : null}

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
        <Field
          label="Berkas CSV"
          htmlFor="csvFile"
          hint="UTF-8, maksimal 1 MB dan 500 baris data per impor."
        >
          <input
            id="csvFile"
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => handleFile(event.target.files?.[0])}
            className="mt-1.5 block w-full cursor-pointer rounded-xl border border-line bg-surface text-sm text-muted shadow-sm file:mr-3 file:cursor-pointer file:border-0 file:bg-surface-muted file:px-3 file:py-2.5 file:text-sm file:font-medium file:text-ink"
          />
        </Field>
        {fileName ? (
          <p className="mt-2 text-xs text-muted">Berkas: {fileName}</p>
        ) : null}

        <Field
          label="Isi CSV"
          htmlFor="csvText"
          hint="Tempel isi CSV di sini atau pilih berkas di atas. Baris yang tidak valid dilewati dan dilaporkan."
        >
          <textarea
            id="csvText"
            value={csv}
            onChange={(event) => {
              setCsv(event.target.value);
              setFileName(null);
              setResult(null);
            }}
            rows={12}
            spellCheck={false}
            className={`${controlClass} font-mono text-xs leading-relaxed`}
            placeholder={template}
          />
        </Field>

        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted">
            Kolom wajib: <code className="font-mono">source</code> dan salah
            satu dari <code className="font-mono">title</code> atau{' '}
            <code className="font-mono">url</code>.
          </p>
          <button
            type="submit"
            disabled={busy}
            className={buttonClass('primary', 'md', 'shrink-0')}
          >
            <UploadIcon className="h-4 w-4" />
            {busy ? 'Mengimpor...' : 'Impor CSV'}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
        <h2 className="text-sm font-semibold tracking-tight">
          Format yang diterima
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Header boleh memakai nama Inggris atau Indonesia, misalnya{' '}
          <code className="font-mono text-xs">judul</code>,{' '}
          <code className="font-mono text-xs">harga</code>,{' '}
          <code className="font-mono text-xs">periode sewa</code>. Angka boleh
          memakai titik ribuan. Tanggal memakai format YYYY-MM-DD.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface-muted/60 p-4 font-mono text-xs leading-relaxed text-muted">
          {template}
        </pre>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Source diisi kode atau nama platform, misalnya{' '}
          <code className="font-mono">olx</code>,{' '}
          <code className="font-mono">rumah123</code>, atau{' '}
          <code className="font-mono">99.co</code>.
        </p>
      </section>

      {result ? (
        <section
          aria-live="polite"
          className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-success-soft text-success">
              <CheckIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold tracking-tight">
                Hasil impor
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                {result.imported} listing diimpor, {result.skipped} duplikat
                dilewati, {result.errors.length} baris gagal.
              </p>
            </div>
            <Link
              href="/listings"
              className={buttonClass('secondary', 'sm', 'sm:ml-auto')}
            >
              Lihat listing
            </Link>
          </div>

          {result.errors.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-[0.08em] text-muted">
                    <th className="py-2 pr-4 font-semibold">Baris</th>
                    <th className="py-2 font-semibold">Masalah</th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((rowError) => (
                    <tr key={rowError.row} className="border-b border-line/60">
                      <td className="py-2 pr-4 font-mono text-xs text-muted">
                        {rowError.row}
                      </td>
                      <td className="py-2 text-danger">{rowError.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}
    </form>
  );
}
