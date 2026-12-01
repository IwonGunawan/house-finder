import { validateEnv } from './env';

describe('validateEnv', () => {
  it('applies defaults for optional values', () => {
    const env = validateEnv({ DATABASE_URL: 'file:./data/phf.db' });

    expect(env).toEqual({
      NODE_ENV: 'development',
      API_PORT: 3101,
      DATABASE_URL: 'file:./data/phf.db',
    });
  });

  it('coerces API_PORT from a string', () => {
    const env = validateEnv({
      DATABASE_URL: 'file:./phf.db',
      API_PORT: '4010',
    });

    expect(env.API_PORT).toBe(4010);
  });

  it('rejects a missing DATABASE_URL', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('rejects a non-SQLite DATABASE_URL', () => {
    expect(() =>
      validateEnv({ DATABASE_URL: 'postgresql://localhost/phf' }),
    ).toThrow(/file:/);
  });

  it('rejects an out-of-range port', () => {
    expect(() =>
      validateEnv({ DATABASE_URL: 'file:./phf.db', API_PORT: '70000' }),
    ).toThrow(/API_PORT/);
  });
});
