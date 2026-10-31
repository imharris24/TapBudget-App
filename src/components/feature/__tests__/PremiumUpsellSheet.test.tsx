import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import { installRealRepos } from '@/db/test-utils/install-repos';
import { setPurchasesSdk, type PurchasesSdk } from '@/services/payments/revenuecat';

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
    purchasePackage: jest.fn().mockResolvedValue({
      customerInfo: {
        entitlements: {
          active: {
            premium: {
              isActive: true,
              productIdentifier: 'premium_monthly',
              expiresDate: null,
            },
          },
        },
      },
    }),
    restorePurchases: jest.fn().mockResolvedValue({
      entitlements: {
        active: {
          premium: {
            isActive: true,
            productIdentifier: 'premium_lifetime',
            expiresDate: null,
          },
        },
      },
    }),
    getCustomerInfo: jest.fn().mockResolvedValue({ entitlements: { active: {} } }),
    presentCodeRedemptionSheet: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as PurchasesSdk;
}

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

describe('PremiumUpsellSheet', () => {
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

  it('renders the monthly and lifetime products with prices', async () => {
    setPurchasesSdk(makeFakeSdk());
    await render(
      <QueryClientProvider client={makeClient()}>
        <PremiumUpsellSheet visible onClose={jest.fn()} context="wallets" />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('$4.99')).toBeOnTheScreen();
    expect(screen.getByText('$49.99')).toBeOnTheScreen();
    expect(screen.getByText('Subscribe')).toBeOnTheScreen();
    expect(screen.getByText('Get lifetime')).toBeOnTheScreen();
  });

  it('purchases the monthly product and closes the sheet', async () => {
    const sdk = makeFakeSdk();
    setPurchasesSdk(sdk);
    const onClose = jest.fn();
    await render(
      <QueryClientProvider client={makeClient()}>
        <PremiumUpsellSheet visible onClose={onClose} />
      </QueryClientProvider>,
    );
    await screen.findByText('$4.99');
    await act(async () => {
      fireEvent.press(screen.getByText('Subscribe'));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(sdk.purchasePackage).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('restores purchases from the restore link', async () => {
    const sdk = makeFakeSdk();
    setPurchasesSdk(sdk);
    const onClose = jest.fn();
    await render(
      <QueryClientProvider client={makeClient()}>
        <PremiumUpsellSheet visible onClose={onClose} />
      </QueryClientProvider>,
    );
    await screen.findByText('$4.99');
    await act(async () => {
      fireEvent.press(screen.getByText('Restore purchases'));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(sdk.restorePurchases).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('shows a fallback message when no products are offered', async () => {
    setPurchasesSdk(
      makeFakeSdk({
        getOfferings: jest.fn().mockResolvedValue({ current: null }),
      }),
    );
    await render(
      <QueryClientProvider client={makeClient()}>
        <PremiumUpsellSheet visible onClose={jest.fn()} />
      </QueryClientProvider>,
    );
    expect(
      await screen.findByText(
        'Premium options are not available right now. Please try again later.',
      ),
    ).toBeOnTheScreen();
  });
});
