import { decryptFromString, encryptToString } from '@/lib/crypto';
import { getSyncDataKey } from '@/services/security/keys';

export async function encryptSyncPayload(plaintext: string): Promise<string> {
  const key = await getSyncDataKey();
  return encryptToString(key, plaintext);
}

export async function decryptSyncPayload(ciphertext: string): Promise<string> {
  const key = await getSyncDataKey();
  return decryptFromString(key, ciphertext);
}
