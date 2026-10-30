import { parseCsvLine, toCsv } from '@/lib/csv';

describe('toCsv', () => {
  it('joins fields with commas and a trailing newline', () => {
    const csv = toCsv(['a', 'b'], [['1', '2']]);
    expect(csv).toBe('a,b\r\n1,2\r\n');
  });

  it('quotes fields containing commas, quotes, or newlines', () => {
    const csv = toCsv(['x'], [['hello, world', 'say "hi"', 'line\nbreak']]);
    expect(csv).toBe('x\r\n"hello, world","say ""hi""","line\nbreak"\r\n');
  });

  it('renders null and undefined as empty fields', () => {
    const csv = toCsv(['a', 'b'], [[null, undefined]]);
    expect(csv).toBe('a,b\r\n,\r\n');
  });
});

describe('parseCsvLine', () => {
  it('parses simple fields', () => {
    expect(parseCsvLine('a,b,c')).toEqual(['a', 'b', 'c']);
  });

  it('parses quoted fields with embedded commas and escaped quotes', () => {
    expect(parseCsvLine('"hello, world","say ""hi"""')).toEqual(['hello, world', 'say "hi"']);
  });

  it('round-trips through toCsv', () => {
    const csv = toCsv(['id', 'note', 'tags'], [['1', 'a,b "quoted"', '[x]']]);
    const lines = csv.split('\r\n').filter(Boolean);
    expect(parseCsvLine(lines[1] as string)).toEqual(['1', 'a,b "quoted"', '[x]']);
  });
});
