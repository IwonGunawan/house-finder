import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { validateEnv } from '../config/env';
import { DatabaseModule } from '@phf/database';
import { HealthModule } from '../health/health.module';
import { ListingsModule } from '../listings/listings.module';
import { MonitoringModule } from '../monitoring/monitoring.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SearchProfilesModule } from '../search-profiles/search-profiles.module';
import { SourcesModule } from '../sources/sources.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    HealthModule,
    SourcesModule,
    SearchProfilesModule,
    ListingsModule,
    MonitoringModule,
    NotificationsModule,
  ],
})
export class AppModule {}
