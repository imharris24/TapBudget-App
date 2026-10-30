import * as SecureStore from 'expo-secure-store';

import { base64ToBytes, bytesToBase64, deriveKey, randomBytes } from '@/lib/crypto';

const DK_STORAGE_KEY = 'tapbudget.security.deviceKey';
const AEK_SALT_KEY = 'tapbudget.security.aekSalt';
const AEK_INFO = 'tapbudget-aek';
const SDK_INFO = 'tapbudget-sdk';
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;

let cachedAek: Uint8Array | null = null;

export async function getDeviceKey(): Promise<Uint8Array> {
  const stored = await SecureStore.getItemAsync(DK_STORAGE_KEY);
  if (stored) {
    return base64ToBytes(stored);
  }
  const dk = randomBytes(KEY_LENGTH);
  await SecureStore.setItemAsync(DK_STORAGE_KEY, bytesToBase64(dk));
  return dk;
}

export async function getAekSalt(): Promise<Uint8Array> {
  const stored = await SecureStore.getItemAsync(AEK_SALT_KEY);
  if (stored) {
    return base64ToBytes(stored);
  }
  const salt = randomBytes(SALT_LENGTH);
  await SecureStore.setItemAsync(AEK_SALT_KEY, bytesToBase64(salt));
  return salt;
}

export async function getAppEncryptionKey(): Promise<Uint8Array> {
  if (cachedAek) {
    return cachedAek;
  }
  const dk = await getDeviceKey();
  const salt = await getAekSalt();
  cachedAek = deriveKey(dk, AEK_INFO, salt, KEY_LENGTH);
  return cachedAek;
}

export async function getSyncDataKey(): Promise<Uint8Array> {
  const dk = await getDeviceKey();
  const salt = await getAekSalt();
  return deriveKey(dk, SDK_INFO, salt, KEY_LENGTH);
}

export function clearAppEncryptionKeyCache(): void {
  cachedAek = null;
}

export async function hasDeviceKey(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(DK_STORAGE_KEY);
  return stored !== null;
}

export async function resetDeviceKey(): Promise<void> {
  await SecureStore.deleteItemAsync(DK_STORAGE_KEY);
  await SecureStore.deleteItemAsync(AEK_SALT_KEY);
  clearAppEncryptionKeyCache();
}
