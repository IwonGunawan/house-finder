import { apiErrorSchema, type ApiIssue } from '@phf/shared-types';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly issues: ApiIssue[],
  ) {
    super(`API request failed with status ${status}`);
  }
}

export function issuesFromErrorBody(body: unknown): ApiIssue[] {
  const parsed = apiErrorSchema.safeParse(body);
  if (parsed.success) {
    return parsed.data.issues ?? [{ path: '', message: parsed.data.message }];
  }
  return [{ path: '', message: 'Terjadi kesalahan yang tidak diketahui.' }];
}

/** Sends JSON from browser code (relative `/api/*` paths) and normalizes errors. */
export async function sendJson(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<unknown> {
  const response = await fetch(path, {
    method,
    headers:
      body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) {
    return undefined;
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiRequestError(response.status, issuesFromErrorBody(payload));
  }
  return payload;
}
