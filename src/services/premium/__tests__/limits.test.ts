import { assertLimit, checkLimit, checkLimitSync, FREE_LIMITS } from '@/services/premium/limits';
import { isPro } from '@/services/premium/gate';

jest.mock('@/services/premium/gate', () => ({
  isPro: jest.fn(),
}));

const isProMock = isPro as jest.MockedFunction<typeof isPro>;

describe('free tier limits', () => {
  it('exposes the documented free limits', () => {
    expect(FREE_LIMITS).toEqual({ wallets: 3, budgets: 3, goals: 1 });
  });

  it('allows creation below the limit for a free user', () => {
    const check = checkLimitSync('wallets', 2, false);
    expect(check.allowed).toBe(true);
    expect(check.limit).toBe(3);
    expect(check.message).toBe('');
  });

  it('blocks creation at the limit for a free user', () => {
    const check = checkLimitSync('wallets', 3, false);
    expect(check.allowed).toBe(false);
    expect(check.message).toContain('3 wallets');
  });

  it('always allows creation for a premium user', () => {
    const check = checkLimitSync('goals', 10, true);
    expect(check.allowed).toBe(true);
    expect(check.isPro).toBe(true);
  });

  it('respects per-kind limits', () => {
    expect(checkLimitSync('budgets', 3, false).allowed).toBe(false);
    expect(checkLimitSync('goals', 1, false).allowed).toBe(false);
    expect(checkLimitSync('goals', 0, false).allowed).toBe(true);
  });

  it('async checkLimit consults the current entitlement', async () => {
    isProMock.mockResolvedValue(false);
    await expect(checkLimit('budgets', 3)).resolves.toMatchObject({
      allowed: false,
      isPro: false,
    });
    isProMock.mockResolvedValue(true);
    await expect(checkLimit('budgets', 3)).resolves.toMatchObject({
      allowed: true,
      isPro: true,
    });
  });

  it('assertLimit throws only when the limit is reached', async () => {
    isProMock.mockResolvedValue(false);
    await expect(assertLimit('wallets', 3)).rejects.toThrow('free plan');
    await expect(assertLimit('wallets', 2)).resolves.toBeUndefined();
  });
});
