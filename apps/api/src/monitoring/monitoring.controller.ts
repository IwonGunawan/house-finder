import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { MonitoringEngine } from '@phf/monitoring-engine';
import type { MonitoringRun } from '@phf/shared-types';
import { toMonitoringRun } from './monitoring.mapper';

const RUN_HISTORY_LIMIT = 20;

@Controller('monitoring/runs')
export class MonitoringController {
  constructor(private readonly engine: MonitoringEngine) {}

  @Get()
  async list(): Promise<MonitoringRun[]> {
    const rows = await this.engine.listRuns(RUN_HISTORY_LIMIT);
    return rows.map(toMonitoringRun);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async runNow(): Promise<MonitoringRun> {
    return toMonitoringRun(await this.engine.runMonitoring('MANUAL'));
  }
}
