import type { MonitoringRun as MonitoringRunRow } from '@phf/database';
import {
  monitoringRunErrorSchema,
  type MonitoringRun,
} from '@phf/shared-types';
import { z } from 'zod';

const errorListSchema = z.array(monitoringRunErrorSchema).catch([]);

export function toMonitoringRun(row: MonitoringRunRow): MonitoringRun {
  return {
    id: row.id,
    trigger: row.trigger,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
    listingsChecked: row.listingsChecked,
    newlyDiscovered: row.newlyDiscovered,
    notificationsCreated: row.notificationsCreated,
    errors: errorListSchema.parse(row.errors),
  };
}
