import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  searchProfileCreateSchema,
  searchProfileIdSchema,
  searchProfileUpdateSchema,
  type SearchProfile,
  type SearchProfileCreateInput,
  type SearchProfileUpdateInput,
} from '@phf/shared-types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { SearchProfilesService } from './search-profiles.service';

@Controller('search-profiles')
export class SearchProfilesController {
  constructor(private readonly searchProfiles: SearchProfilesService) {}

  @Get()
  list(): Promise<SearchProfile[]> {
    return this.searchProfiles.list();
  }

  @Get(':id')
  get(
    @Param('id', new ZodValidationPipe(searchProfileIdSchema)) id: string,
  ): Promise<SearchProfile> {
    return this.searchProfiles.get(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(searchProfileCreateSchema))
    input: SearchProfileCreateInput,
  ): Promise<SearchProfile> {
    return this.searchProfiles.create(input);
  }

  @Patch(':id')
  update(
    @Param('id', new ZodValidationPipe(searchProfileIdSchema)) id: string,
    @Body(new ZodValidationPipe(searchProfileUpdateSchema))
    input: SearchProfileUpdateInput,
  ): Promise<SearchProfile> {
    return this.searchProfiles.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', new ZodValidationPipe(searchProfileIdSchema)) id: string,
  ): Promise<void> {
    await this.searchProfiles.remove(id);
  }
}
