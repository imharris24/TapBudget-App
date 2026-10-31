import { Linking, Platform } from 'react-native';

import {
  getEntitlementStatus,
  syncEntitlementFromCustomerInfo,
  type EntitlementStatus,
} from '@/services/premium/gate';
import { PREMIUM_LIFETIME, PREMIUM_MONTHLY, type PremiumProduct, type ProductId } from './products';
import { configurePurchases, getPurchasesSdk } from './revenuecat';

async function ensureConfigured(): Promise<void> {
  await configurePurchases();
  if (!getPurchasesSdk()) {
    throw new Error('Purchases is not configured');
  }
}

export async function getProducts(): Promise<PremiumProduct[]> {
  await configurePurchases();
  const sdk = getPurchasesSdk();
  if (!sdk) {
    return [];
  }
  const offerings = await sdk.getOfferings();
  const packages = offerings.current?.availablePackages ?? [];
  const products: PremiumProduct[] = [];
  for (const pkg of packages) {
    const isMonthly = pkg.identifier === PREMIUM_MONTHLY;
    const isLifetime = pkg.identifier === PREMIUM_LIFETIME;
    if (!isMonthly && !isLifetime) {
      continue;
    }
    products.push({
      id: pkg.identifier,
      title: pkg.product.title || pkg.identifier,
      description: pkg.product.description,
      price: pkg.product.priceString,
      period: isMonthly ? 'monthly' : 'lifetime',
    });
  }
  return products;
}

export async function purchaseProduct(id: ProductId): Promise<EntitlementStatus> {
  await ensureConfigured();
  const sdk = getPurchasesSdk();
  if (!sdk) {
    throw new Error('Purchases is not configured');
  }
  const offerings = await sdk.getOfferings();
  const pkg = offerings.current?.availablePackages.find((item) => item.identifier === id);
  if (!pkg) {
    throw new Error('Selected product is not available');
  }
  const { customerInfo } = await sdk.purchasePackage(pkg);
  return syncEntitlementFromCustomerInfo(customerInfo);
}

export async function restorePurchases(): Promise<EntitlementStatus> {
  await ensureConfigured();
  const sdk = getPurchasesSdk();
  if (!sdk) {
    throw new Error('Purchases is not configured');
  }
  const customerInfo = await sdk.restorePurchases();
  return syncEntitlementFromCustomerInfo(customerInfo);
}

export async function syncEntitlement(): Promise<EntitlementStatus> {
  await configurePurchases();
  const sdk = getPurchasesSdk();
  if (!sdk) {
    return getEntitlementStatus();
  }
  const customerInfo = await sdk.getCustomerInfo();
  return syncEntitlementFromCustomerInfo(customerInfo);
}

export async function openManagement(): Promise<void> {
  await configurePurchases();
  const sdk = getPurchasesSdk();
  if (!sdk) {
    return;
  }
  const customerInfo = await sdk.getCustomerInfo();
  if (customerInfo.managementURL) {
    await Linking.openURL(customerInfo.managementURL);
    return;
  }
  if (sdk.presentCodeRedemptionSheet) {
    await sdk.presentCodeRedemptionSheet();
    return;
  }
  const fallbackUrl =
    Platform.OS === 'ios'
      ? 'https://apps.apple.com/account/subscriptions'
      : 'https://play.google.com/store/account/subscriptions';
  await Linking.openURL(fallbackUrl);
}
