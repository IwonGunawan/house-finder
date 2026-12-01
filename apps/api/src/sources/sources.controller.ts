import { Controller, Get } from '@nestjs/common';
import type { Source } from '@phf/shared-types';
import { SourcesService } from './sources.service';

@Controller('sources')
export class SourcesController {
  constructor(private readonly sources: SourcesService) {}

  @Get()
  list(): Promise<Source[]> {
    return this.sources.list();
  }
}
