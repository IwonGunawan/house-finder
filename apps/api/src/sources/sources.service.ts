import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@phf/database';
import type { Source, SourceUpdateInput } from '@phf/shared-types';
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

  async update(id: string, input: SourceUpdateInput): Promise<Source> {
    const existing = await this.prisma.source.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Sumber ${id} tidak ditemukan.`);
    }
    const row = await this.prisma.source.update({
      where: { id },
      data: { integrationStatus: input.integrationStatus },
    });
    return toSource(row);
  }
}
