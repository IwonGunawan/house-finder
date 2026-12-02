import { ConflictException, Injectable, Logger } from '@nestjs/common';
import type { Prisma, MonitoringRun } from '@phf/database';
import { PrismaService } from '@phf/database';
import type {
  MonitoringRunError,
  MonitoringRunStatus,
  MonitoringTrigger,
  NotificationType,
} from '@phf/shared-types';
import {
  assessDuplicate,
  classifyListing,
  matchesAnySearchProfile,
  VERIFICATION_MAX_AGE_DAYS,
} from '@phf/property-domain';
import { createNotification } from './notifications.js';
import {
  toListingState,
  toProfileMatchListing,
  type ListingState,
} from './listing-state.js';
import {
  loadActiveProfileCriteria,
  type DatabaseTransaction,
} from './profile-criteria.js';

/** Once a day at 06:00 in Jakarta time. */
export const DAILY_MONITORING_CRON = '0 6 * * *';
export const MONITORING_TIME_ZONE = 'Asia/Jakarta';

interface RunTotals {
  listingsChecked: number;
  newlyDiscovered: number;
  notificationsCreated: number;
}

const EMPTY_TOTALS: RunTotals = {
  listingsChecked: 0,
  newlyDiscovered: 0,
  notificationsCreated: 0,
};

/**
 * Daily monitoring. Each source is processed in its own transaction, so one
 * failing source rolls back only its own work and is reported in the run log.
 * Only one run may execute at a time; the process is the single SQLite writer.
 */
@Injectable()
export class MonitoringEngine {
  private readonly logger = new Logger(MonitoringEngine.name);
  private running = false;

  constructor(private readonly prisma: PrismaService) {}

  async runMonitoring(trigger: MonitoringTrigger): Promise<MonitoringRun> {
    if (this.running) {
      throw new ConflictException('Monitoring sedang berjalan.');
    }
    this.running = true;
    try {
      return await this.execute(trigger);
    } finally {
      this.running = false;
    }
  }

  listRuns(limit: number): Promise<MonitoringRun[]> {
    return this.prisma.monitoringRun.findMany({
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
  }

  private async execute(trigger: MonitoringTrigger): Promise<MonitoringRun> {
    const run = await this.prisma.monitoringRun.create({
      data: { trigger, status: 'RUNNING' },
    });
    const totals: RunTotals = { ...EMPTY_TOTALS };
    const errors: MonitoringRunError[] = [];
    let status: MonitoringRunStatus = 'SUCCEEDED';

    try {
      const sources = await this.prisma.source.findMany({
        where: { integrationStatus: { not: 'DISABLED' } },
        orderBy: { code: 'asc' },
      });

      for (const source of sources) {
        try {
          const part = await this.prisma.$transaction((tx) =>
            this.processSource(tx, source),
          );
          addTotals(totals, part);
        } catch (error) {
          this.logger.error(
            `Monitoring untuk sumber ${source.code} gagal`,
            stackOf(error),
          );
          errors.push({
            source: source.code,
            message: `Pemrosesan sumber ${source.name} gagal.`,
          });
          await createNotification(this.prisma, {
            type: 'SOURCE_ERROR',
            title: 'Sumber gagal diproses',
            message: `Monitoring untuk ${source.name} gagal. Sumber lain tetap diproses.`,
          });
          totals.notificationsCreated += 1;
        }
      }

      if (errors.length === 0) {
        await createNotification(this.prisma, {
          type: 'MONITORING_SUCCEEDED',
          title: 'Monitoring berhasil',
          message: `${totals.listingsChecked} listing diperiksa, ${totals.newlyDiscovered} baru ditemukan.`,
        });
        totals.notificationsCreated += 1;
      } else {
        status = errors.length === sources.length ? 'FAILED' : 'PARTIAL';
      }
    } catch (error) {
      this.logger.error('Monitoring gagal sebelum selesai', stackOf(error));
      status = 'FAILED';
      errors.push({
        source: null,
        message: 'Monitoring gagal sebelum selesai.',
      });
    }

    return this.prisma.monitoringRun.update({
      where: { id: run.id },
      data: {
        status,
        finishedAt: new Date(),
        ...totals,
        errors: errors as unknown as Prisma.InputJsonValue,
      },
    });
  }

  private async processSource(
    tx: DatabaseTransaction,
    source: { id: string; code: string; name: string },
  ): Promise<RunTotals> {
    const totals: RunTotals = { ...EMPTY_TOTALS };
    const now = new Date();
    const allRows = await tx.listing.findMany({ include: { source: true } });
    const profiles = await loadActiveProfileCriteria(tx);
    const allStates = allRows.map(toListingState);
    const ownRows = allRows.filter((row) => row.sourceId === source.id);
    totals.listingsChecked = ownRows.length;

    for (const row of ownRows) {
      const state = toListingState(row);
      const classification = classifyListing(
        {
          listedAt: row.listedAt,
          firstSeenAt: row.firstSeenAt,
          lastVerifiedAt: row.lastVerifiedAt,
          status: row.status,
        },
        now,
      );
      if (classification.newlyDiscovered) {
        totals.newlyDiscovered += 1;
      }
      if (!matchesAnySearchProfile(toProfileMatchListing(state), profiles)) {
        continue;
      }

      if (
        classification.newlyDiscovered &&
        !(await notificationExists(tx, 'LISTING_FOUND', row.id))
      ) {
        await createNotification(tx, {
          type: 'LISTING_FOUND',
          title: 'Listing baru ditemukan',
          message: `${listingLabel(state)} dari ${source.name} cocok dengan profil pencarian.`,
          listingId: row.id,
        });
        totals.notificationsCreated += 1;
      }

      if (classification.newlyDiscovered) {
        totals.notificationsCreated += await flagPossibleDuplicates(
          tx,
          state,
          allStates,
        );
      }

      if (
        classification.needsVerification &&
        !(await verificationNoticeExists(tx, row.id, row.lastVerifiedAt))
      ) {
        await createNotification(tx, {
          type: 'VERIFICATION_NEEDED',
          title: 'Listing perlu diverifikasi',
          message: `${listingLabel(state)} belum diverifikasi dalam ${VERIFICATION_MAX_AGE_DAYS} hari terakhir. Periksa kembali di sumber asalnya.`,
          listingId: row.id,
        });
        totals.notificationsCreated += 1;
      }
    }

    return totals;
  }
}

async function flagPossibleDuplicates(
  tx: DatabaseTransaction,
  state: ListingState,
  candidates: ListingState[],
): Promise<number> {
  let created = 0;
  for (const other of candidates) {
    if (other.id === state.id) {
      continue;
    }
    const assessment = assessDuplicate(state, other);
    if (assessment.confidence === null) {
      continue;
    }
    if (await duplicatePairFlagged(tx, state.id, other.id)) {
      continue;
    }
    const confidence = assessment.confidence === 'HIGH' ? 'tinggi' : 'sedang';
    await createNotification(tx, {
      type: 'POSSIBLE_DUPLICATE',
      title: 'Kemungkinan listing duplikat',
      message: `${listingLabel(state)} (${state.sourceCode}) mungkin sama dengan ${listingLabel(other)} (${other.sourceCode}). Keyakinan ${confidence}. ${assessment.reasons.join(' ')}`,
      listingId: state.id,
      relatedListingId: other.id,
    });
    created += 1;
  }
  return created;
}

async function notificationExists(
  tx: DatabaseTransaction,
  type: NotificationType,
  listingId: string,
): Promise<boolean> {
  const count = await tx.notification.count({
    where: { type, listingId },
  });
  return count > 0;
}

async function duplicatePairFlagged(
  tx: DatabaseTransaction,
  leftId: string,
  rightId: string,
): Promise<boolean> {
  const count = await tx.notification.count({
    where: {
      type: 'POSSIBLE_DUPLICATE',
      OR: [
        { listingId: leftId, relatedListingId: rightId },
        { listingId: rightId, relatedListingId: leftId },
      ],
    },
  });
  return count > 0;
}

/**
 * A verification notice is repeated only after the listing was verified again:
 * a never-verified listing gets one notice; after a verification at time T, a
 * new notice is allowed once the listing is stale again.
 */
async function verificationNoticeExists(
  tx: DatabaseTransaction,
  listingId: string,
  lastVerifiedAt: Date | null,
): Promise<boolean> {
  const count = await tx.notification.count({
    where: {
      type: 'VERIFICATION_NEEDED',
      listingId,
      createdAt: { gte: lastVerifiedAt ?? new Date(0) },
    },
  });
  return count > 0;
}

function listingLabel(state: ListingState): string {
  return state.title ?? 'Listing tanpa judul';
}

function addTotals(target: RunTotals, part: RunTotals): void {
  target.listingsChecked += part.listingsChecked;
  target.newlyDiscovered += part.newlyDiscovered;
  target.notificationsCreated += part.notificationsCreated;
}

function stackOf(error: unknown): string {
  return error instanceof Error
    ? (error.stack ?? error.message)
    : String(error);
}
