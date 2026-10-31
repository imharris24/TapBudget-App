import { parseReceiptText, recognizeReceiptText } from '../ocr';

describe('parseReceiptText', () => {
  it('extracts merchant and total amount from a typical receipt', () => {
    const result = parseReceiptText(
      ['Corner Cafe', '12 Main Street', 'Item    $4.50', 'Item    $2.00', 'TOTAL    $6.50'].join('\n'),
    );
    expect(result.merchant).toBe('Corner Cafe');
    expect(result.amountMinor).toBe(650);
    expect(result.currency).toBe('USD');
  });

  it('detects a currency symbol other than USD', () => {
    const result = parseReceiptText(['TOTAL   €12.34'].join('\n'));
    expect(result.amountMinor).toBe(1234);
    expect(result.currency).toBe('EUR');
  });

  it('falls back to the largest amount when no total line is present', () => {
    const result = parseReceiptText(['Coffee 3.00', 'Bagel 4.50', 'Juice 2.25'].join('\n'));
    expect(result.amountMinor).toBe(450);
  });

  it('parses parenthesised and negative amounts as positive', () => {
    expect(parseReceiptText(['TOTAL   (8.75)'].join('\n')).amountMinor).toBe(875);
    expect(parseReceiptText(['TOTAL   -8.75'].join('\n')).amountMinor).toBe(875);
  });

  it('skips receipt boilerplate when choosing a merchant', () => {
    const result = parseReceiptText(['RECEIPT', 'Thank you', 'Super Mart', 'TOTAL  $9.99'].join('\n'));
    expect(result.merchant).toBe('Super Mart');
  });

  it('detects a date in common formats', () => {
    const result = parseReceiptText(['Corner Cafe', '12/03/2024', 'TOTAL  $5.00'].join('\n'));
    expect(result.date).not.toBeNull();
    const d = new Date(result.date as number);
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(12);
  });

  it('returns null fields for empty text', () => {
    const result = parseReceiptText('');
    expect(result.merchant).toBeNull();
    expect(result.amountMinor).toBeNull();
    expect(result.date).toBeNull();
  });
});

describe('recognizeReceiptText', () => {
  it('returns null when no OCR module is injected', async () => {
    expect(await recognizeReceiptText('file:///receipts/a.jpg')).toBeNull();
  });

  it('delegates to an injected OCR module', async () => {
    (globalThis as { __tapbudgetOcr?: unknown }).__tapbudgetOcr = {
      recognize: jest.fn().mockResolvedValue('Corner Cafe TOTAL 6.50'),
    };
    try {
      const text = await recognizeReceiptText('file:///receipts/a.jpg');
      expect(text).toBe('Corner Cafe TOTAL 6.50');
    } finally {
      delete (globalThis as { __tapbudgetOcr?: unknown }).__tapbudgetOcr;
    }
  });
});
