import {
  searchProfileSchema,
  type SearchProfile,
  type SearchProfileCreateInput,
  type SearchProfileUpdateInput,
} from '@phf/shared-types';
import { sendJson } from './api-client';

async function send(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: unknown,
): Promise<SearchProfile | undefined> {
  const payload = await sendJson(path, method, body);
  return payload === undefined ? undefined : searchProfileSchema.parse(payload);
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
