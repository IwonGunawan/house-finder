'use client';

import { useState } from 'react';
import type { IntegrationStatus, Source } from '@phf/shared-types';
import { Badge } from '../ui/badge';
import { buttonClass } from '../ui/button-styles';
import { CheckIcon, ShieldIcon } from '../ui/icons';
import {
  integrationStatusDescription,
  integrationStatusLabel,
  integrationStatusOptions,
  integrationStatusTone,
} from '../../lib/source-labels';
import { updateSource } from '../../lib/sources-client';

export function SourceSettings({ sources }: { sources: Source[] }) {
  const [statuses, setStatuses] = useState<Record<string, IntegrationStatus>>(
    () =>
      Object.fromEntries(
        sources.map((source) => [source.id, source.integrationStatus]),
      ),
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  async function save(source: Source) {
    const status = statuses[source.id];
    if (status === source.integrationStatus) {
      return;
    }
    setSavingId(source.id);
    setErrorId(null);
    setSavedId(null);
    try {
      await updateSource(source.id, status);
      setSavedId(source.id);
    } catch {
      setErrorId(source.id);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex gap-3 rounded-2xl border border-brand/20 bg-brand-soft p-4 text-brand-ink">
        <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="text-sm leading-relaxed">
          <p className="font-semibold">Integrasi mengikuti izin platform</p>
          <p className="mt-1">
            Aplikasi tidak memakai scraping yang melanggar ketentuan, bypass
            CAPTCHA, login otomatis, atau endpoint internal. URL dan metadata
            manual serta CSV selalu tersedia untuk semua sumber.
          </p>
        </div>
      </div>

      <ul className="grid gap-4 xl:grid-cols-2">
        {sources.map((source) => {
          const selected = statuses[source.id];
          const changed = selected !== source.integrationStatus;
          const saving = savingId === source.id;

          return (
            <li
              key={source.id}
              className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold tracking-tight">
                    {source.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {source.code}
                  </p>
                </div>
                <Badge tone={integrationStatusTone(selected)}>
                  {integrationStatusLabel(selected)}
                </Badge>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted">
                {integrationStatusDescription[selected]}
              </p>

              <div className="mt-auto pt-4">
                <label
                  htmlFor={`source-status-${source.id}`}
                  className="block text-xs font-medium text-muted"
                >
                  Status integrasi
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <select
                    id={`source-status-${source.id}`}
                    value={selected}
                    onChange={(event) => {
                      setStatuses((current) => ({
                        ...current,
                        [source.id]: event.target.value as IntegrationStatus,
                      }));
                      setSavedId(null);
                      setErrorId(null);
                    }}
                    className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10"
                  >
                    {integrationStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => save(source)}
                    disabled={!changed || saving}
                    className={buttonClass('secondary', 'sm', 'shrink-0')}
                  >
                    <CheckIcon className="h-3.5 w-3.5" />
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
                {savedId === source.id ? (
                  <p className="mt-2 text-xs font-medium text-success">
                    Status tersimpan.
                  </p>
                ) : null}
                {errorId === source.id ? (
                  <p role="alert" className="mt-2 text-xs text-danger">
                    Gagal menyimpan status. Coba lagi.
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
