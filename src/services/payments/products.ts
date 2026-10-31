export const PREMIUM_MONTHLY = 'premium_monthly';
export const PREMIUM_LIFETIME = 'premium_lifetime';

export const PRODUCT_IDS = {
  premiumMonthly: PREMIUM_MONTHLY,
  premiumLifetime: PREMIUM_LIFETIME,
} as const;

export type ProductId = (typeof PRODUCT_IDS)[keyof typeof PRODUCT_IDS];

export const PREMIUM_ENTITLEMENT_ID = 'premium';

export interface PremiumProduct {
  id: ProductId;
  title: string;
  description: string;
  price: string;
  period: 'monthly' | 'lifetime';
}
