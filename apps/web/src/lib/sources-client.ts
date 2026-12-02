import {
  sourceSchema,
  type IntegrationStatus,
  type Source,
} from '@phf/shared-types';
import { sendJson } from './api-client';

export async function updateSource(
  id: string,
  integrationStatus: IntegrationStatus,
): Promise<Source> {
  return sourceSchema.parse(
    await sendJson(`/api/sources/${encodeURIComponent(id)}`, 'PATCH', {
      integrationStatus,
    }),
  );
}
