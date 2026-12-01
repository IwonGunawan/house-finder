'use client';

import { useEffect, useState } from 'react';
import { healthResponseSchema } from '@phf/shared-types';
import { Badge } from '../components/ui/badge';

type State =
  | { kind: 'loading' }
  | { kind: 'ok'; timestamp: string }
  | { kind: 'error'; message: string };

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
    return <Badge>Checking API…</Badge>;
  }
  if (state.kind === 'ok') {
    return (
      <Badge tone="success" title={state.timestamp}>
        API and database are up
      </Badge>
    );
  }
  return <Badge tone="danger">{state.message}</Badge>;
}
