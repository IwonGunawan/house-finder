import { healthResponseSchema } from '@phf/shared-types';
import type { PrismaService } from '@phf/database';
import { HealthService } from './health.service';

function serviceWith(queryRaw: jest.Mock): HealthService {
  return new HealthService({ $queryRaw: queryRaw } as unknown as PrismaService);
}

describe('HealthService', () => {
  it('reports ok when the database answers', async () => {
    const result = await serviceWith(
      jest.fn().mockResolvedValue([{ 1: 1 }]),
    ).check();

    expect(result).toMatchObject({ status: 'ok', database: 'up' });
    expect(healthResponseSchema.safeParse(result).success).toBe(true);
  });

  it('reports error when the database query fails', async () => {
    const result = await serviceWith(
      jest.fn().mockRejectedValue(new Error('database is locked')),
    ).check();

    expect(result).toMatchObject({ status: 'error', database: 'down' });
    expect(healthResponseSchema.safeParse(result).success).toBe(true);
  });
});
