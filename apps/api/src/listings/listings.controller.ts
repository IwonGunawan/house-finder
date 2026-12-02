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
  Put,
} from '@nestjs/common';
import {
  favoriteUpsertSchema,
  listingCreateSchema,
  listingIdSchema,
  listingImportInputSchema,
  listingUpdateSchema,
  type Favorite,
  type FavoriteUpsertInput,
  type Listing,
  type ListingCreateInput,
  type ListingImportInput,
  type ListingImportResult,
  type ListingUpdateInput,
} from '@phf/shared-types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Get()
  list(): Promise<Listing[]> {
    return this.listings.list();
  }

  @Post('import')
  importCsv(
    @Body(new ZodValidationPipe(listingImportInputSchema))
    input: ListingImportInput,
  ): Promise<ListingImportResult> {
    return this.listings.importCsv(input.csv);
  }

  @Get(':id')
  get(
    @Param('id', new ZodValidationPipe(listingIdSchema)) id: string,
  ): Promise<Listing> {
    return this.listings.get(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(listingCreateSchema))
    input: ListingCreateInput,
  ): Promise<Listing> {
    return this.listings.create(input);
  }

  @Patch(':id')
  update(
    @Param('id', new ZodValidationPipe(listingIdSchema)) id: string,
    @Body(new ZodValidationPipe(listingUpdateSchema))
    input: ListingUpdateInput,
  ): Promise<Listing> {
    return this.listings.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', new ZodValidationPipe(listingIdSchema)) id: string,
  ): Promise<void> {
    await this.listings.remove(id);
  }

  @Put(':id/favorite')
  setFavorite(
    @Param('id', new ZodValidationPipe(listingIdSchema)) id: string,
    @Body(new ZodValidationPipe(favoriteUpsertSchema))
    input: FavoriteUpsertInput,
  ): Promise<Favorite> {
    return this.listings.setFavorite(id, input);
  }

  @Delete(':id/favorite')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeFavorite(
    @Param('id', new ZodValidationPipe(listingIdSchema)) id: string,
  ): Promise<void> {
    await this.listings.removeFavorite(id);
  }
}
