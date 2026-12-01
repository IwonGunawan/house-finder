import { ServiceUnavailableException } from '@nestjs/common';
import type { HealthResponse } from '@phf/shared-types';
import { HealthController } from './health.controller';
import type { HealthService } from './health.service';

function controllerWith(result: HealthResponse): HealthController {
  return new HealthController({
    check: jest.fn().mockResolvedValue(result),
  } as unknown as HealthService);
}

const timestamp = '2026-12-01T00:00:00.000Z';

describe('HealthController', () => {
  it('returns the health payload when everything is up', async () => {
    const payload: HealthResponse = { status: 'ok', database: 'up', timestamp };

    await expect(controllerWith(payload).check()).resolves.toEqual(payload);
  });

  it('answers 503 when a dependency is down', async () => {
    const payload: HealthResponse = {
      status: 'error',
      database: 'down',
      timestamp,
    };

    await expect(controllerWith(payload).check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
