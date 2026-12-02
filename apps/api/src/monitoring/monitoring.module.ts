import { Module } from '@nestjs/common';
import {
  ListingChangeRecorder,
  MonitoringEngine,
} from '@phf/monitoring-engine';
import { MonitoringController } from './monitoring.controller';
import { MonitoringScheduler } from './monitoring.scheduler';

@Module({
  controllers: [MonitoringController],
  providers: [MonitoringEngine, MonitoringScheduler, ListingChangeRecorder],
  exports: [ListingChangeRecorder],
})
export class MonitoringModule {}
