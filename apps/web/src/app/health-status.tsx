'use client';

import { useEffect, useState } from 'react';
import { healthResponseSchema } from '@phf/shared-types';

type State =
  | { kind: 'loading' }
  | { kind: 'ok'; timestamp: string }
  | { kind: 'error'; message: string };

function StatusRow({
  tone,
  title,
  detail,
}: {
  tone: 'loading' | 'ok' | 'error';
  title: string;
  detail?: string;
}) {
  const styles = {
    loading: 'border-line bg-surface-muted/60 text-muted',
    ok: 'border-success/20 bg-success-soft text-success',
    error: 'border-danger/20 bg-danger-soft text-danger',
  }[tone];

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 ${styles}`}
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0">
        {tone === 'ok' ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-50" />
        ) : null}
        <span
          className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
            tone === 'loading' ? 'animate-pulse bg-muted' : 'bg-current'
          }`}
        />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {detail ? <p className="mt-0.5 text-xs opacity-75">{detail}</p> : null}
      </div>
    </div>
  );
}

export function HealthStatus() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        // A 503 still carries a valid health body, so parse it regardless of res.ok.
        const res = await fetch('/api/health', { signal: controller.signal });
        const parsed = healthResponseSchema.safeParse(await res.json());

        if (!parsed.success) {
          setState({ kind: 'error', message: 'Unexpected API response' });
        } else if (parsed.data.status === 'ok') {
          setState({ kind: 'ok', timestamp: parsed.data.timestamp });
        } else {
          setState({ kind: 'error', message: 'Database is down' });
        }
      } catch {
        if (!controller.signal.aborted) {
          setState({ kind: 'error', message: 'API is unreachable' });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  if (state.kind === 'loading') {
    return <StatusRow tone="loading" title="Checking API…" />;
  }
  if (state.kind === 'ok') {
    return (
      <StatusRow
        tone="ok"
        title="API and database are up"
        detail="Siap memproses profil pencarian"
      />
    );
  }
  return (
    <StatusRow
      tone="error"
      title={state.message}
      detail="Periksa proses API dan database"
    />
  );
}
