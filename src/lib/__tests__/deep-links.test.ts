import { parseDeepLink, routeForNotification } from '../deep-links';

describe('parseDeepLink', () => {
  it('parses the add link with default expense kind', () => {
    expect(parseDeepLink('tapbudget://add')).toEqual({ route: 'add', kind: 'expense' });
  });

  it('parses the add link with an explicit income kind', () => {
    expect(parseDeepLink('tapbudget://add/income')).toEqual({ route: 'add', kind: 'income' });
  });

  it('parses a transaction link with an id', () => {
    expect(parseDeepLink('tapbudget://transaction/abc-123')).toEqual({
      route: 'transaction',
      id: 'abc-123',
    });
  });

  it('parses a transaction link with an encoded id', () => {
    expect(parseDeepLink('tapbudget://transaction/a%20b')).toEqual({
      route: 'transaction',
      id: 'a b',
    });
  });

  it('parses tab routes', () => {
    expect(parseDeepLink('tapbudget://budgets')).toEqual({ route: 'tab', tab: 'budgets' });
    expect(parseDeepLink('tapbudget://stats')).toEqual({ route: 'tab', tab: 'stats' });
  });

  it('handles a bare path form without a scheme', () => {
    expect(parseDeepLink('tapbudget:/add')).toEqual({ route: 'add', kind: 'expense' });
  });

  it('ignores query strings', () => {
    expect(parseDeepLink('tapbudget://transaction/1?source=widget')).toEqual({
      route: 'transaction',
      id: '1',
    });
  });

  it('returns null for empty or unknown links', () => {
    expect(parseDeepLink('')).toBeNull();
    expect(parseDeepLink('tapbudget://unknown/thing')).toBeNull();
    expect(parseDeepLink('https://example.com/foo')).toBeNull();
  });
});

describe('routeForNotification', () => {
  it('routes a transaction id', () => {
    expect(routeForNotification({ transactionId: 'tx-1' })).toEqual({
      route: 'transaction',
      id: 'tx-1',
    });
  });

  it('routes a recurring id', () => {
    expect(routeForNotification({ recurringId: 'r-1' })).toEqual({ route: 'recurring' });
  });

  it('routes a budget id', () => {
    expect(routeForNotification({ budgetId: 'b-1' })).toEqual({ route: 'budgets' });
  });

  it('routes an add action', () => {
    expect(routeForNotification({ route: 'add', kind: 'income' })).toEqual({
      route: 'add',
      kind: 'income',
    });
  });

  it('returns null when nothing matches', () => {
    expect(routeForNotification({})).toBeNull();
    expect(routeForNotification({ other: 'x' })).toBeNull();
  });
});
