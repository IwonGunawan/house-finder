import { resolveSqlitePath } from './sqlite-path.js';

describe('resolveSqlitePath', () => {
  it('resolves a relative path against the base directory', () => {
    expect(resolveSqlitePath('file:./data/phf.db', '/srv/phf')).toBe(
      '/srv/phf/data/phf.db',
    );
  });

  it('keeps an absolute path unchanged', () => {
    expect(resolveSqlitePath('file:/var/lib/phf/phf.db', '/srv/phf')).toBe(
      '/var/lib/phf/phf.db',
    );
  });

  it('rejects URLs that are not SQLite file URLs', () => {
    expect(() => resolveSqlitePath('postgresql://localhost/phf')).toThrow(
      /file:/,
    );
  });
});
