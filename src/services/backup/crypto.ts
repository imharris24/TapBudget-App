import {
  base64ToBytes,
  bytesToBase64,
  decryptFromString,
  encryptToString,
  pbkdf2Sha256,
  randomBytes,
} from '@/lib/crypto';

export const BACKUP_ENCRYPTION_VERSION = 1;
const PBKDF2_ITERATIONS = 100_000;

export interface EncryptedBackup {
  version: number;
  salt: string;
  payload: string;
}

export function encryptBackup(json: string, passphrase: string): EncryptedBackup {
  const salt = randomBytes(16);
  const key = pbkdf2Sha256(passphrase, salt, PBKDF2_ITERATIONS);
  return {
    version: BACKUP_ENCRYPTION_VERSION,
    salt: bytesToBase64(salt),
    payload: encryptToString(key, json),
  };
}

export function decryptBackup(encrypted: EncryptedBackup, passphrase: string): string {
  const salt = base64ToBytes(encrypted.salt);
  const key = pbkdf2Sha256(passphrase, salt, PBKDF2_ITERATIONS);
  return decryptFromString(key, encrypted.payload);
}
