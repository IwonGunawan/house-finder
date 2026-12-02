import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@phf/database';
import type { Notification } from '@phf/shared-types';
import { toNotification } from './notifications.mapper';

const LIST_LIMIT = 100;

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<Notification[]> {
    const rows = await this.prisma.notification.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: LIST_LIMIT,
    });
    return rows.map(toNotification);
  }

  async setRead(id: string, read: boolean): Promise<Notification> {
    const existing = await this.prisma.notification.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Notifikasi ${id} tidak ditemukan.`);
    }
    const row = await this.prisma.notification.update({
      where: { id },
      data: {
        readAt: read ? (existing.readAt ?? new Date()) : null,
      },
    });
    return toNotification(row);
  }
}
