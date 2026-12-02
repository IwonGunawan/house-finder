import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import {
  notificationIdSchema,
  notificationUpdateSchema,
  type Notification,
  type NotificationUpdateInput,
} from '@phf/shared-types';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(): Promise<Notification[]> {
    return this.notifications.list();
  }

  @Patch(':id')
  setRead(
    @Param('id', new ZodValidationPipe(notificationIdSchema)) id: string,
    @Body(new ZodValidationPipe(notificationUpdateSchema))
    input: NotificationUpdateInput,
  ): Promise<Notification> {
    return this.notifications.setRead(id, input.read);
  }
}
