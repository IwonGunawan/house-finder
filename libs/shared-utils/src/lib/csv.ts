/**
 * Minimal RFC 4180-style CSV parser: quoted fields, escaped quotes, embedded
 * newlines, CRLF, and a UTF-8 BOM. No external dependency is needed for the
 * small personal CSV files this app imports.
 */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const pushRow = () => {
    row.push(field);
    field = '';
    if (row.some((cell) => cell.trim() !== '')) {
      rows.push(row);
    }
    row = [];
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field === '') {
      inQuotes = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\r' || character === '\n') {
      if (character === '\r' && text[index + 1] === '\n') {
        index += 1;
      }
      pushRow();
    } else {
      field += character;
    }
  }

  if (inQuotes) {
    throw new Error('CSV tidak valid: tanda kutip tidak ditutup.');
  }

  if (field !== '' || row.length > 0) {
    pushRow();
  }

  return rows;
}
