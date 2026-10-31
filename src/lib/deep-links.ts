export type TabRoute = 'home' | 'stats' | 'wallets' | 'budgets' | 'goals' | 'settings';

export type DeepLink =
  | { route: 'add'; kind: 'expense' | 'income' }
  | { route: 'transaction'; id: string }
  | { route: 'tab'; tab: TabRoute };

const TAB_ROUTES: readonly TabRoute[] = [
  'home',
  'stats',
  'wallets',
  'budgets',
  'goals',
  'settings',
];

function stripScheme(url: string): string {
  const scheme = url.match(/^[a-z][a-z0-9+.-]*:(?:\/\/)?/i);
  return scheme ? url.slice(scheme[0].length) : url;
}

export function parseDeepLink(url: string): DeepLink | null {
  if (!url) {
    return null;
  }
  const path = stripScheme(url)
    .replace(/^\/+/, '')
    .replace(/[?#].*$/, '');
  const segments = path.split('/').filter(Boolean);
  const head = segments[0]?.toLowerCase() ?? '';
  if (head === 'add') {
    return { route: 'add', kind: segments[1] === 'income' ? 'income' : 'expense' };
  }
  if (head === 'transaction' && segments[1]) {
    return { route: 'transaction', id: decodeURIComponent(segments[1]) };
  }
  if ((TAB_ROUTES as readonly string[]).includes(head)) {
    return { route: 'tab', tab: head as TabRoute };
  }
  return null;
}

export type NotificationRoute =
  | { route: 'add'; kind: 'expense' | 'income' }
  | { route: 'transaction'; id: string }
  | { route: 'recurring' }
  | { route: 'budgets' };

export function routeForNotification(data: Record<string, unknown>): NotificationRoute | null {
  const transactionId = data.transactionId;
  if (typeof transactionId === 'string' && transactionId.length > 0) {
    return { route: 'transaction', id: transactionId };
  }
  const recurringId = data.recurringId;
  if (typeof recurringId === 'string' && recurringId.length > 0) {
    return { route: 'recurring' };
  }
  const budgetId = data.budgetId;
  if (typeof budgetId === 'string' && budgetId.length > 0) {
    return { route: 'budgets' };
  }
  const route = data.route;
  if (route === 'add') {
    return { route: 'add', kind: data.kind === 'income' ? 'income' : 'expense' };
  }
  return null;
}
