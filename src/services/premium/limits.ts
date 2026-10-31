import { isPro } from './gate';

export const FREE_LIMITS = {
  wallets: 3,
  budgets: 3,
  goals: 1,
} as const;

export type LimitKind = keyof typeof FREE_LIMITS;

export interface LimitCheck {
  kind: LimitKind;
  allowed: boolean;
  current: number;
  limit: number;
  isPro: boolean;
  message: string;
}

export function checkLimitSync(kind: LimitKind, current: number, pro: boolean): LimitCheck {
  const limit = FREE_LIMITS[kind];
  const allowed = pro || current < limit;
  return {
    kind,
    allowed,
    current,
    limit,
    isPro: pro,
    message: allowed
      ? ''
      : `The free plan allows up to ${limit} ${kind}. Upgrade to Premium for unlimited.`,
  };
}

export async function checkLimit(kind: LimitKind, current: number): Promise<LimitCheck> {
  return checkLimitSync(kind, current, await isPro());
}

export async function assertLimit(kind: LimitKind, current: number): Promise<void> {
  const check = await checkLimit(kind, current);
  if (!check.allowed) {
    throw new Error(check.message);
  }
}
