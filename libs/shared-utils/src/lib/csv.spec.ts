import { parseCsv } from './csv.js';

describe('parseCsv', () => {
  it('parses simple rows and removes the BOM', () => {
    expect(parseCsv('\uFEFFtitle,price\nRumah,5000000\n')).toEqual([
      ['title', 'price'],
      ['Rumah', '5000000'],
    ]);
  });

  it('keeps commas, quotes, and newlines inside quoted fields', () => {
    const csv = 'title,description\r\n"Rumah, bagus","Dua ""kolam""\r\ntaman"';

    expect(parseCsv(csv)).toEqual([
      ['title', 'description'],
      ['Rumah, bagus', 'Dua "kolam"\r\ntaman'],
    ]);
  });

  it('ignores blank lines', () => {
    expect(parseCsv('a,b\n\n1,2\n,\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('rejects an unclosed quote', () => {
    expect(() => parseCsv('a,b\n"tidak ditutup,2')).toThrow(
      'tanda kutip tidak ditutup',
    );
  });
});
