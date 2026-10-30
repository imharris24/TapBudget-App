import * as SecureStore from 'expo-secure-store';

import {
  getDeviceKey,
  getAppEncryptionKey,
  getSyncDataKey,
  hasDeviceKey,
  resetDeviceKey,
  clearAppEncryptionKeyCache,
} from '../keys';
import { bytesToHexString } from '@/lib/crypto';

function resetSecureStore(): void {
  (SecureStore as unknown as { __reset?: () => void }).__reset?.();
  clearAppEncryptionKeyCache();
}

describe('key hierarchy', () => {
  beforeEach(() => {
    resetSecureStore();
  });

  it('generates and persists a device key', async () => {
    expect(await hasDeviceKey()).toBe(false);
    const dk = await getDeviceKey();
    expect(dk.length).toBe(32);
    expect(await hasDeviceKey()).toBe(true);

    const again = await getDeviceKey();
    expect(bytesToHexString(dk)).toBe(bytesToHexString(again));
  });

  it('derives a deterministic app encryption key', async () => {
    const a = await getAppEncryptionKey();
    const b = await getAppEncryptionKey();
    expect(a.length).toBe(32);
    expect(bytesToHexString(a)).toBe(bytesToHexString(b));
  });

  it('derives a sync data key distinct from the AEK', async () => {
    const aek = await getAppEncryptionKey();
    const sdk = await getSyncDataKey();
    expect(sdk.length).toBe(32);
    expect(bytesToHexString(sdk)).not.toBe(bytesToHexString(aek));
  });

  it('resets all keys', async () => {
    await getDeviceKey();
    await getAppEncryptionKey();
    await resetDeviceKey();
    expect(await hasDeviceKey()).toBe(false);
    const dk = await getDeviceKey();
    expect(dk.length).toBe(32);
  });
});
