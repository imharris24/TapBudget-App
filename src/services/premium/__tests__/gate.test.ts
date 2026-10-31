import { installRealRepos } from '@/db/test-utils/install-repos';
import {
  getEntitlementStatus,
  isPro,
  requirePro,
  setPro,
  syncEntitlementFromCustomerInfo,
} from '@/services/premium/gate';

describe('premium gate', () => {
  beforeEach(async () => {
    await installRealRepos();
  });

  it('defaults to free', async () => {
    await expect(isPro()).resolves.toBe(false);
    await expect(getEntitlementStatus()).resolves.toMatchObject({
      isPro: false,
      source: null,
      productId: null,
      expiresAt: null,
    });
  });

  it('setPro flips the cached entitlement on and off', async () => {
    await setPro(true);
    await expect(isPro()).resolves.toBe(true);
    await setPro(false);
    await expect(isPro()).resolves.toBe(false);
  });

  it('requirePro rejects for free users', async () => {
    await expect(requirePro()).rejects.toThrow('Premium');
    await setPro(true);
    await expect(requirePro()).resolves.toBeUndefined();
  });

  it('syncs entitlement from a RevenueCat customer info snapshot', async () => {
    const status = await syncEntitlementFromCustomerInfo({
      entitlements: {
        active: {
          premium: {
            isActive: true,
            productIdentifier: 'premium_lifetime',
            expiresDate: null,
          },
        },
      },
    });
    expect(status).toMatchObject({
      isPro: true,
      source: 'revenuecat',
      productId: 'premium_lifetime',
    });
    await expect(isPro()).resolves.toBe(true);
  });

  it('syncs entitlement off when RevenueCat reports inactive', async () => {
    await setPro(true);
    const status = await syncEntitlementFromCustomerInfo({
      entitlements: { active: {} },
    });
    expect(status.isPro).toBe(false);
    await expect(isPro()).resolves.toBe(false);
  });

  it('stores the expiry date from a subscription entitlement', async () => {
    const status = await syncEntitlementFromCustomerInfo({
      entitlements: {
        active: {
          premium: {
            isActive: true,
            productIdentifier: 'premium_monthly',
            expiresDate: '2026-11-30T00:00:00Z',
          },
        },
      },
    });
    expect(status.expiresAt).toBe(Date.parse('2026-11-30T00:00:00Z'));
  });
});
