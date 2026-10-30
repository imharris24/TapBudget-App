import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import {
  bytesToHex,
  concatBytes,
  hexToBytes,
  utf8ToBytes,
} from '@noble/hashes/utils.js';
import * as expoCrypto from 'expo-crypto';

const GCM_TAG_LENGTH = 16;
const GCM_IV_LENGTH = 12;
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export interface EncryptedPayload {
  iv: string;
  data: string;
  tag: string;
}

export function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  expoCrypto.getRandomValues(buf);
  return buf;
}

export function toBytes(value: string | Uint8Array): Uint8Array {
  return typeof value === 'string' ? utf8ToBytes(value) : value;
}

export function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

export function bytesToHexString(bytes: Uint8Array): string {
  return bytesToHex(bytes);
}

export function hexStringToBytes(hex: string): Uint8Array {
  return hexToBytes(hex);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] as number;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += BASE64_CHARS[a >> 2];
    out += BASE64_CHARS[((a & 3) << 4) | ((b ?? 0) >> 4)];
    out += b === undefined ? '=' : BASE64_CHARS[((b & 15) << 2) | ((c ?? 0) >> 6)];
    out += c === undefined ? '=' : BASE64_CHARS[c & 63];
  }
  return out;
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/=+$/, '');
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const a = BASE64_CHARS.indexOf(clean[i] as string);
    const b = BASE64_CHARS.indexOf(clean[i + 1] as string);
    const c = clean[i + 2] !== undefined ? BASE64_CHARS.indexOf(clean[i + 2] as string) : -1;
    const d = clean[i + 3] !== undefined ? BASE64_CHARS.indexOf(clean[i + 3] as string) : -1;
    out.push((a << 2) | (b >> 4));
    if (c !== -1) {
      out.push(((b & 15) << 4) | (c >> 2));
    }
    if (d !== -1) {
      out.push(((c & 3) << 6) | d);
    }
  }
  return new Uint8Array(out);
}

export function deriveKey(
  ikm: Uint8Array,
  info: string,
  salt: Uint8Array,
  length = 32,
): Uint8Array {
  return hkdf(sha256, ikm, salt, utf8ToBytes(info), length);
}

export function encryptAesGcm(
  key: Uint8Array,
  plaintext: string | Uint8Array,
  aad?: Uint8Array,
): EncryptedPayload {
  const iv = randomBytes(GCM_IV_LENGTH);
  const aes = gcm(key, iv, aad);
  const out = aes.encrypt(toBytes(plaintext));
  const tag = out.slice(out.length - GCM_TAG_LENGTH);
  const data = out.slice(0, out.length - GCM_TAG_LENGTH);
  return {
    iv: bytesToBase64(iv),
    data: bytesToBase64(data),
    tag: bytesToBase64(tag),
  };
}

export function decryptAesGcm(
  key: Uint8Array,
  payload: EncryptedPayload,
  aad?: Uint8Array,
): Uint8Array {
  const iv = base64ToBytes(payload.iv);
  const data = base64ToBytes(payload.data);
  const tag = base64ToBytes(payload.tag);
  const ciphertext = concatBytes(data, tag);
  const aes = gcm(key, iv, aad);
  return aes.decrypt(ciphertext);
}

export function encryptToString(key: Uint8Array, plaintext: string, aad?: Uint8Array): string {
  const payload = encryptAesGcm(key, plaintext, aad);
  return `${payload.iv}.${payload.data}.${payload.tag}`;
}

export function decryptFromString(key: Uint8Array, serialized: string, aad?: Uint8Array): string {
  const parts = serialized.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload');
  }
  const payload: EncryptedPayload = { iv: parts[0] as string, data: parts[1] as string, tag: parts[2] as string };
  return bytesToUtf8(decryptAesGcm(key, payload, aad));
}

export function pbkdf2Sha256(password: string, salt: Uint8Array, iterations = 50_000): Uint8Array {
  return pbkdf2(sha256, password, salt, { c: iterations, dkLen: 32 });
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] as number) ^ (b[i] as number);
  }
  return diff === 0;
}
