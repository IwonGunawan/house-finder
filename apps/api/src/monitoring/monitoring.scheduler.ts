import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  DAILY_MONITORING_CRON,
  MONITORING_TIME_ZONE,
  MonitoringEngine,
} from '@phf/monitoring-engine';

@Injectable()
export class MonitoringScheduler {
  private readonly logger = new Logger(MonitoringScheduler.name);

  constructor(private readonly engine: MonitoringEngine) {}

  @Cron(DAILY_MONITORING_CRON, {
    name: 'daily-monitoring',
    timeZone: MONITORING_TIME_ZONE,
  })
  async runDaily(): Promise<void> {
    try {
      const run = await this.engine.runMonitoring('SCHEDULED');
      this.logger.log(`Monitoring harian selesai: ${run.status}`);
    } catch (error) {
      if (error instanceof ConflictException) {
        this.logger.warn(
          'Monitoring harian dilewati: run sebelumnya masih berjalan.',
        );
        return;
      }
      this.logger.error(
        'Monitoring harian gagal',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
