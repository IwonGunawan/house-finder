import {
  searchProfileSchema,
  type SearchProfile,
  type SearchProfileCreateInput,
  type SearchProfileUpdateInput,
} from '@phf/shared-types';
import { issuesFromErrorBody } from './profile-form';

export class ProfileApiError extends Error {
  constructor(readonly issues: { path: string; message: string }[]) {
    super('Profile request failed');
  }
}

async function send(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
): Promise<SearchProfile | undefined> {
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
    throw new ProfileApiError(issuesFromErrorBody(payload));
  }
  return searchProfileSchema.parse(payload);
}

export async function createSearchProfile(
  input: SearchProfileCreateInput,
): Promise<SearchProfile> {
  const profile = await send('/api/search-profiles', 'POST', input);
  return profile as SearchProfile;
}

export async function updateSearchProfile(
  id: string,
  input: SearchProfileUpdateInput,
): Promise<SearchProfile> {
  const profile = await send(
    `/api/search-profiles/${encodeURIComponent(id)}`,
    'PATCH',
    input,
  );
  return profile as SearchProfile;
}

export async function deleteSearchProfile(id: string): Promise<void> {
  await send(`/api/search-profiles/${encodeURIComponent(id)}`, 'DELETE');
}
