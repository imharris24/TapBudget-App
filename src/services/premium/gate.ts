import { settingsRepository } from '@/db/repositories';

export const PREMIUM_ENTITLEMENT_KEY = 'premium_entitlement';
export const PREMIUM_ACTIVE_VALUE = 'active';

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
