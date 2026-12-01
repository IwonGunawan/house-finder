import { Injectable } from '@nestjs/common';
import { PrismaService } from '@phf/database';
import type { Source } from '@phf/shared-types';
import { toSource } from '../search-profiles/search-profile.mapper';

@Injectable()
export class SourcesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<Source[]> {
    const rows = await this.prisma.source.findMany({
      orderBy: { name: 'asc' },
    });
    return rows.map(toSource);
  }
}
