import type { CustomerInfo } from 'react-native-purchases';

import { installRealRepos } from '@/db/test-utils/install-repos';
import { getEntitlementStatus } from '@/services/premium/gate';
import { PREMIUM_ENTITLEMENT_ID } from '@/services/payments/products';
import {
  configurePurchases,
  getPurchasesSdk,
  setPurchasesSdk,
  type PurchasesSdk,
} from '@/services/payments/revenuecat';
import {
  getProducts,
  purchaseProduct,
  restorePurchases,
  syncEntitlement,
} from '@/services/payments/service';

function customerInfo(active: boolean, productIdentifier = 'premium_monthly'): CustomerInfo {
  return {
    entitlements: {
      active: active
        ? {
            [PREMIUM_ENTITLEMENT_ID]: {
              isActive: true,
              productIdentifier,
              expiresDate: null,
              purchaseDate: '2026-10-01T00:00:00Z',
            },
          }
        : {},
    },
  } as unknown as CustomerInfo;
}

const MONTHLY_PACKAGE = {
  identifier: 'premium_monthly',
  product: {
    identifier: 'premium_monthly',
    title: 'Premium Monthly',
    description: 'All features. Cancel anytime.',
    priceString: '$4.99',
    currencyCode: 'USD',
  },
};

const LIFETIME_PACKAGE = {
  identifier: 'premium_lifetime',
  product: {
    identifier: 'premium_lifetime',
    title: 'Premium Lifetime',
    description: 'One-time purchase.',
    priceString: '$49.99',
    currencyCode: 'USD',
  },
};

function makeFakeSdk(overrides: Partial<PurchasesSdk> = {}): PurchasesSdk {
  return {
    configure: jest.fn(),
    setLogLevel: jest.fn().mockResolvedValue(undefined),
    getOfferings: jest.fn().mockResolvedValue({
      current: { availablePackages: [MONTHLY_PACKAGE, LIFETIME_PACKAGE] },
    }),
    purchasePackage: jest
      .fn()
      .mockResolvedValue({ customerInfo: customerInfo(true, 'premium_monthly') }),
    restorePurchases: jest.fn().mockResolvedValue(customerInfo(true, 'premium_lifetime')),
    getCustomerInfo: jest.fn().mockResolvedValue(customerInfo(false)),
    presentCodeRedemptionSheet: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as PurchasesSdk;
}

describe('payments service (mocked RevenueCat)', () => {
  const originalKey = process.env.EXPO_PUBLIC_RC_API_KEY;

  beforeAll(() => {
    process.env.EXPO_PUBLIC_RC_API_KEY = 'test-key';
  });

  afterAll(() => {
    if (originalKey === undefined) {
      delete process.env.EXPO_PUBLIC_RC_API_KEY;
    } else {
      process.env.EXPO_PUBLIC_RC_API_KEY = originalKey;
    }
  });

  beforeEach(async () => {
    await installRealRepos();
  });

  afterEach(() => {
    setPurchasesSdk(null);
  });

  it('does not configure the SDK when no API key is present', async () => {
    const key = process.env.EXPO_PUBLIC_RC_API_KEY;
    delete process.env.EXPO_PUBLIC_RC_API_KEY;
    setPurchasesSdk(null);
    await configurePurchases();
    expect(getPurchasesSdk()).toBeNull();
    if (key !== undefined) {
      process.env.EXPO_PUBLIC_RC_API_KEY = key;
    }
  });

  it('returns the monthly and lifetime products from offerings', async () => {
    const fake = makeFakeSdk();
    setPurchasesSdk(fake);
    const products = await getProducts();
    expect(products).toHaveLength(2);
    expect(products[0]).toMatchObject({
      id: 'premium_monthly',
      price: '$4.99',
      period: 'monthly',
    });
    expect(products[1]).toMatchObject({
      id: 'premium_lifetime',
      price: '$49.99',
      period: 'lifetime',
    });
  });

  it('purchases a product and flips the local entitlement on', async () => {
    const fake = makeFakeSdk();
    setPurchasesSdk(fake);
    const status = await purchaseProduct('premium_monthly');
    expect(fake.purchasePackage).toHaveBeenCalled();
    expect(status.isPro).toBe(true);
    expect(status.source).toBe('revenuecat');
    expect(status.productId).toBe('premium_monthly');
    expect(await getEntitlementStatus()).toMatchObject({
      isPro: true,
      source: 'revenuecat',
      productId: 'premium_monthly',
    });
  });

  it('restores a lifetime purchase and marks the entitlement active', async () => {
    const fake = makeFakeSdk();
    setPurchasesSdk(fake);
    const status = await restorePurchases();
    expect(fake.restorePurchases).toHaveBeenCalled();
    expect(status.isPro).toBe(true);
    expect(status.productId).toBe('premium_lifetime');
  });

  it('syncs the entitlement off when RevenueCat reports no active entitlement', async () => {
    const fake = makeFakeSdk();
    setPurchasesSdk(fake);
    const status = await syncEntitlement();
    expect(fake.getCustomerInfo).toHaveBeenCalled();
    expect(status.isPro).toBe(false);
  });

  it('throws when trying to purchase without a configured SDK', async () => {
    const key = process.env.EXPO_PUBLIC_RC_API_KEY;
    delete process.env.EXPO_PUBLIC_RC_API_KEY;
    setPurchasesSdk(null);
    await expect(purchaseProduct('premium_monthly')).rejects.toThrow('Purchases is not configured');
    if (key !== undefined) {
      process.env.EXPO_PUBLIC_RC_API_KEY = key;
    }
  });
});
