import { Module } from '@nestjs/common';
import { MonitoringModule } from '../monitoring/monitoring.module';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';

@Module({
  imports: [MonitoringModule],
  controllers: [ListingsController],
  providers: [ListingsService],
})
export class ListingsModule {}
