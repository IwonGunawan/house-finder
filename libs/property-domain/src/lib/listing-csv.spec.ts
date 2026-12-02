import { parseListingCsv } from './listing-csv.js';

const header =
  'source,title,url,description,externalId,price,rentPeriod,locationName,latitude,longitude,bedrooms,bathrooms,landArea,buildingArea,listedAt,status';

describe('parseListingCsv', () => {
  it('maps a complete row and normalizes numbers and dates', () => {
    const result = parseListingCsv(
      `${header}\nolx,Rumah Bagus,https://www.olx.co.id/item/1,"Dua lantai, ada taman",EXT-1,"5.000.000",bulanan,Kebayoran,-6.2415,106.7996,3,2,120,90,2026-11-30,ACTIVE`,
    );

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      row: 2,
      source: 'olx',
      input: {
        title: 'Rumah Bagus',
        description: 'Dua lantai, ada taman',
        externalId: 'EXT-1',
        price: 5_000_000,
        rentPeriod: 'MONTHLY',
        locationName: 'Kebayoran',
        latitude: -6.2415,
        longitude: 106.7996,
        bedrooms: 3,
        bathrooms: 2,
        landArea: 120,
        buildingArea: 90,
        listedAt: '2026-11-30T00:00:00.000Z',
        status: 'ACTIVE',
      },
    });
  });

  it('accepts Indonesian headers and yearly periods', () => {
    const result = parseListingCsv(
      'sumber,judul,harga,periode sewa\nRumah123,Rumah Tahunan,120000000,tahunan',
    );

    expect(result.errors).toEqual([]);
    expect(result.rows[0].source).toBe('Rumah123');
    expect(result.rows[0].input.rentPeriod).toBe('YEARLY');
  });

  it('keeps valid rows when other rows fail', () => {
    const result = parseListingCsv(
      `source,title,price\nolx,Rumah A,5000000\nolx,Rumah B,tidak-angka\nlamudi,,9000000`,
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].input.title).toBe('Rumah A');
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].row).toBe(3);
    expect(result.errors[0].message).toContain('harga');
    expect(result.errors[1].row).toBe(4);
    expect(result.errors[1].message).toContain('judul atau URL');
  });

  it('rejects unknown statuses and half coordinate pairs', () => {
    const result = parseListingCsv(
      'source,title,status,latitude\nolx,Rumah,SEWA,-6.2',
    );

    expect(result.rows).toEqual([]);
    expect(result.errors[0].message).toContain('status');
    expect(result.errors[0].message).toContain('longitude');
  });

  it('requires source and identity columns in the header', () => {
    const missingSource = parseListingCsv('title\nRumah');
    const missingIdentity = parseListingCsv('source\nolx');

    expect(missingSource.errors[0].row).toBe(1);
    expect(missingSource.errors[0].message).toContain('source');
    expect(missingIdentity.errors[0].message).toContain('title');
    expect(missingIdentity.errors[0].message).toContain('url');
  });

  it('reports an empty file and an unclosed quote', () => {
    expect(parseListingCsv('')).toEqual({
      rows: [],
      errors: [{ row: 1, message: 'CSV kosong.' }],
    });
    expect(
      parseListingCsv('source,title\nolx,"tidak ditutup').errors[0].message,
    ).toContain('tanda kutip');
  });
});
