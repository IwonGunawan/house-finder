import { healthResponseSchema } from './health.js';

describe('healthResponseSchema', () => {
  it('accepts a valid health payload', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      database: 'up',
      timestamp: new Date().toISOString(),
    });

    expect(result.success).toBe(true);
  });

  it('rejects an unknown status', () => {
    const result = healthResponseSchema.safeParse({
      status: 'degraded',
      database: 'up',
      timestamp: new Date().toISOString(),
    });

    expect(result.success).toBe(false);
  });

  it('rejects a non-ISO timestamp', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      database: 'up',
      timestamp: 'yesterday',
    });

    expect(result.success).toBe(false);
  });
});
