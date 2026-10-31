import { settingsRepository } from '@/db/repositories';
import { PREMIUM_ENTITLEMENT_ID } from '@/services/payments/products';

export const PREMIUM_ENTITLEMENT_KEY = 'premium_entitlement';
export const PREMIUM_ACTIVE_VALUE = 'active';
export const PREMIUM_SOURCE_KEY = 'premium_source';
export const PREMIUM_PRODUCT_KEY = 'premium_product';
export const PREMIUM_EXPIRES_KEY = 'premium_expires_at';

export interface EntitlementStatus {
  isPro: boolean;
  source: 'revenuecat' | 'manual' | null;
  productId: string | null;
  expiresAt: number | null;
}

export interface CustomerEntitlementSnapshot {
  entitlements: {
    active: Record<
      string,
      { isActive: boolean; productIdentifier?: string; expiresDate?: string | null }
    >;
  };
}

export async function isPro(): Promise<boolean> {
  const value = await settingsRepository.get(PREMIUM_ENTITLEMENT_KEY);
  return value === PREMIUM_ACTIVE_VALUE;
}

export async function setPro(active: boolean): Promise<void> {
  if (active) {
    await settingsRepository.set(PREMIUM_ENTITLEMENT_KEY, PREMIUM_ACTIVE_VALUE);
  } else {
    await settingsRepository.remove(PREMIUM_ENTITLEMENT_KEY);
  }
}

export async function requirePro(): Promise<void> {
  if (!(await isPro())) {
    throw new Error('This feature requires a Premium subscription');
  }
}

export async function getEntitlementStatus(): Promise<EntitlementStatus> {
  const [value, source, productId, expires] = await Promise.all([
    settingsRepository.get(PREMIUM_ENTITLEMENT_KEY),
    settingsRepository.get(PREMIUM_SOURCE_KEY),
    settingsRepository.get(PREMIUM_PRODUCT_KEY),
    settingsRepository.get(PREMIUM_EXPIRES_KEY),
  ]);
  const expiresAt = expires ? Date.parse(expires) : NaN;
  return {
    isPro: value === PREMIUM_ACTIVE_VALUE,
    source: source === 'revenuecat' ? 'revenuecat' : source === 'manual' ? 'manual' : null,
    productId: productId || null,
    expiresAt: Number.isFinite(expiresAt) ? expiresAt : null,
  };
}

export async function syncEntitlementFromCustomerInfo(
  customerInfo: CustomerEntitlementSnapshot,
): Promise<EntitlementStatus> {
  const entitlement = customerInfo.entitlements.active[PREMIUM_ENTITLEMENT_ID];
  const active = entitlement?.isActive === true;
  await setPro(active);
  await settingsRepository.set(PREMIUM_SOURCE_KEY, 'revenuecat');
  if (entitlement?.productIdentifier) {
    await settingsRepository.set(PREMIUM_PRODUCT_KEY, entitlement.productIdentifier);
  } else {
    await settingsRepository.remove(PREMIUM_PRODUCT_KEY);
  }
  if (entitlement?.expiresDate) {
    await settingsRepository.set(PREMIUM_EXPIRES_KEY, entitlement.expiresDate);
  } else {
    await settingsRepository.remove(PREMIUM_EXPIRES_KEY);
  }
  return getEntitlementStatus();
}
