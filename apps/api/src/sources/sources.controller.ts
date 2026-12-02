import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import {
  sourceIdSchema,
  sourceUpdateSchema,
  type Source,
  type SourceUpdateInput,
} from '@phf/shared-types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { SourcesService } from './sources.service';

@Controller('sources')
export class SourcesController {
  constructor(private readonly sources: SourcesService) {}

  @Get()
  list(): Promise<Source[]> {
    return this.sources.list();
  }

  @Patch(':id')
  update(
    @Param('id', new ZodValidationPipe(sourceIdSchema)) id: string,
    @Body(new ZodValidationPipe(sourceUpdateSchema))
    input: SourceUpdateInput,
  ): Promise<Source> {
    return this.sources.update(id, input);
  }
}
