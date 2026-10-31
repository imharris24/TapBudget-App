import {
  buildStatementRows,
  detectStatementColumns,
  detectStatementLayout,
  parseAmountCell,
  parseStatementCsv,
} from '../parseCsv';

describe('parseStatementCsv', () => {
  it('parses headers and rows, handling quoted commas', () => {
    const result = parseStatementCsv(
      ['date,description,amount', '01/02/2024,"Coffee, tea",4.50', '02/02/2024,Salary,1000'].join('\n'),
    );
    expect(result.headers).toEqual(['date', 'description', 'amount']);
    expect(result.rows).toEqual([
      ['01/02/2024', 'Coffee, tea', '4.50'],
      ['02/02/2024', 'Salary', '1000'],
    ]);
  });

  it('returns empty for blank input', () => {
    expect(parseStatementCsv('')).toEqual({ headers: [], rows: [] });
  });
});

describe('detectStatementColumns', () => {
  it('detects date, description and amount columns', () => {
    const map = detectStatementColumns(['Transaction Date', 'Narration', 'Amount']);
    expect(map.date).toBe(0);
    expect(map.description).toBe(1);
    expect(map.amount).toBe(2);
  });

  it('detects paired debit and credit columns', () => {
    const map = detectStatementColumns(['Date', 'Details', 'Debit', 'Credit']);
    expect(map.debit).toBe(2);
    expect(map.credit).toBe(3);
    expect(map.amount).toBeNull();
  });

  it('does not treat a debit column as an amount column', () => {
    const map = detectStatementColumns(['Date', 'Debit']);
    expect(map.debit).toBe(1);
    expect(map.amount).toBeNull();
  });
});

describe('detectStatementLayout', () => {
  it('infers the date and amount columns by sampling unnamed headers', () => {
    const headers = ['A', 'B', 'C'];
    const rows = [
      ['31/01/2024', 'Store', '12.34'],
      ['01/02/2024', 'Cafe', '5.00'],
    ];
    const map = detectStatementLayout(headers, rows);
    expect(map.date).toBe(0);
    expect(map.amount).toBe(2);
  });
});

describe('parseAmountCell', () => {
  it('parses plain amounts', () => {
    expect(parseAmountCell('12.34')).toBe(12.34);
    expect(parseAmountCell('$1,234.56')).toBe(1234.56);
  });

  it('parses parenthesised amounts as negative', () => {
    expect(parseAmountCell('(45.00)')).toBe(-45);
  });

  it('parses dr/cr suffixes', () => {
    expect(parseAmountCell('50.00 dr')).toBe(-50);
    expect(parseAmountCell('50.00 cr')).toBe(50);
  });

  it('returns null for non-numeric values', () => {
    expect(parseAmountCell('N/A')).toBeNull();
    expect(parseAmountCell('')).toBeNull();
  });
});

describe('buildStatementRows', () => {
  it('builds valid rows with sign-derived kinds', () => {
    const rows = buildStatementRows(
      ['Date', 'Details', 'Amount'],
      [
        ['01/02/2024', 'Coffee', '-4.50'],
        ['02/02/2024', 'Salary', '1000.00'],
      ],
      { date: 0, description: 1, amount: 2, debit: null, credit: null },
      'USD',
    );
    expect(rows[0]?.kind).toBe('expense');
    expect(rows[0]?.amountMinor).toBe(-450);
    expect(rows[0]?.valid).toBe(true);
    expect(rows[1]?.kind).toBe('income');
    expect(rows[1]?.amountMinor).toBe(100000);
  });

  it('combines debit and credit columns', () => {
    const rows = buildStatementRows(
      ['Date', 'Debit', 'Credit'],
      [['01/02/2024', '10.00', '']],
      { date: 0, description: null, amount: null, debit: 1, credit: 2 },
      'USD',
    );
    expect(rows[0]?.amountMinor).toBe(-1000);
    expect(rows[0]?.kind).toBe('expense');
  });

  it('flags invalid rows with a reason', () => {
    const rows = buildStatementRows(
      ['Date', 'Amount'],
      [
        ['not-a-date', '10.00'],
        ['01/02/2024', '0'],
      ],
      { date: 0, description: null, amount: 1, debit: null, credit: null },
      'USD',
    );
    expect(rows[0]?.valid).toBe(false);
    expect(rows[0]?.error).toMatch(/date/i);
    expect(rows[1]?.valid).toBe(false);
    expect(rows[1]?.error).toMatch(/amount/i);
  });
});
