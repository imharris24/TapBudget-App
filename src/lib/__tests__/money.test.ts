import { formatMoney, formatSignedMoney, toMinor, toMajor } from '../money';

describe('money', () => {
  it('converts decimal strings to integer minor units', () => {
    expect(toMinor('12.34')).toBe(1234);
    expect(toMinor('0.01')).toBe(1);
    expect(toMinor('100')).toBe(10000);
  });

  it('adds without float drift', () => {
    expect(toMinor('0.1') + toMinor('0.2')).toBe(toMinor('0.3'));
    expect(toMinor('1.004') + toMinor('0.005')).toBe(toMinor('1.01'));
  });

  it('strips separators', () => {
    expect(toMinor('1_000.99')).toBe(100099);
    expect(toMinor('1,000.99')).toBe(100099);
    expect(toMinor(' 1000.50 ')).toBe(100050);
  });

  it('rounds at the boundary to an integer', () => {
    expect(toMinor('0.005')).toBe(1);
    expect(toMinor('0.004')).toBe(0);
    expect(toMinor('0.999')).toBe(100);
  });

  it('preserves sign', () => {
    expect(toMinor('-5.50')).toBe(-550);
    expect(toMinor('-0.01')).toBe(-1);
    expect(formatMoney(-550, 'USD')).toBe('-$5.50');
  });

  it('formats with currency symbol and thousands grouping', () => {
    expect(formatMoney(1234, 'USD')).toBe('$12.34');
    expect(formatMoney(123456, 'USD')).toBe('$1,234.56');
    expect(formatMoney(0, 'USD')).toBe('$0.00');
  });

  it('handles zero-decimal currencies', () => {
    expect(toMinor('1235', 'JPY')).toBe(1235);
    expect(formatMoney(1235, 'JPY')).toBe('¥1,235');
  });

  it('handles INR', () => {
    expect(formatMoney(123456, 'INR')).toBe('₹1,234.56');
  });

  it('converts minor to major string', () => {
    expect(toMajor(1234, 'USD')).toBe('12.34');
    expect(toMajor(-550, 'USD')).toBe('-5.50');
    expect(toMajor(1235, 'JPY')).toBe('1235');
  });

  it('formats signed money', () => {
    expect(formatSignedMoney(1234, 'USD')).toBe('+$12.34');
    expect(formatSignedMoney(-1234, 'USD')).toBe('-$12.34');
    expect(formatSignedMoney(0, 'USD')).toBe('$0.00');
  });
});
