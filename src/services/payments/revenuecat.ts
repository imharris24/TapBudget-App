import Constants from 'expo-constants';
import Purchases from 'react-native-purchases';
import type {
  CustomerInfo,
  MakePurchaseResult,
  PurchasesOfferings,
  PurchasesPackage,
} from 'react-native-purchases';

export interface PurchasesSdk {
  configure(apiKey: string): void;
  getOfferings(): Promise<PurchasesOfferings>;
  purchasePackage(aPackage: PurchasesPackage): Promise<MakePurchaseResult>;
  restorePurchases(): Promise<CustomerInfo>;
  getCustomerInfo(): Promise<CustomerInfo>;
  setLogLevel(level: string): Promise<void>;
  setAppUserId?(appUserId: string): Promise<void>;
  presentCodeRedemptionSheet(): Promise<void>;
}

let sdk: PurchasesSdk | null = null;

export function getPurchasesApiKey(): string | null {
  const extra = Constants.expoConfig?.extra as { rcApiKey?: string } | undefined;
  return extra?.rcApiKey ?? process.env.EXPO_PUBLIC_RC_API_KEY ?? null;
}

export function getPurchasesSdk(): PurchasesSdk | null {
  return sdk;
}

export function setPurchasesSdk(next: PurchasesSdk | null): void {
  sdk = next;
}

export function isConfigured(): boolean {
  return sdk !== null;
}

export async function configurePurchases(): Promise<void> {
  if (sdk) {
    return;
  }
  const apiKey = getPurchasesApiKey();
  if (!apiKey) {
    return;
  }
  const real = Purchases as unknown as PurchasesSdk;
  await real.setLogLevel('INFO');
  real.configure(apiKey);
  sdk = real;
}

export async function setPurchasesAppUserId(appUserId: string): Promise<void> {
  await configurePurchases();
  const current = getPurchasesSdk();
  if (current?.setAppUserId) {
    await current.setAppUserId(appUserId);
  }
}
