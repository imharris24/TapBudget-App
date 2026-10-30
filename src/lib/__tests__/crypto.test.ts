import {
  decryptAesGcm,
  decryptFromString,
  deriveKey,
  encryptAesGcm,
  encryptToString,
  pbkdf2Sha256,
  bytesToHexString,
  bytesToBase64,
  base64ToBytes,
  constantTimeEqual,
} from '../crypto';

describe('crypto', () => {
  it('encrypts and decrypts a round-trip', () => {
    const key = new Uint8Array(32).fill(7);
    const payload = encryptAesGcm(key, 'hello world');
    const decrypted = decryptAesGcm(key, payload);
    expect(new TextDecoder().decode(decrypted)).toBe('hello world');
  });

  it('throws when decrypting with the wrong key', () => {
    const key = new Uint8Array(32).fill(7);
    const wrong = new Uint8Array(32).fill(8);
    const payload = encryptAesGcm(key, 'secret');
    expect(() => decryptAesGcm(wrong, payload)).toThrow();
  });

  it('throws when ciphertext is tampered (GCM auth)', () => {
    const key = new Uint8Array(32).fill(7);
    const payload = encryptAesGcm(key, 'secret');
    const tampered = { ...payload, data: `${payload.data.slice(0, -2)}AA` };
    expect(() => decryptAesGcm(key, tampered)).toThrow();
  });

  it('derives keys deterministically for same salt', () => {
    const ikm = new Uint8Array(32).fill(3);
    const salt = new Uint8Array(16).fill(9);
    const a = deriveKey(ikm, 'tapbudget-aek', salt);
    const b = deriveKey(ikm, 'tapbudget-aek', salt);
    expect(bytesToHexString(a)).toBe(bytesToHexString(b));
    expect(a.length).toBe(32);
  });

  it('derives different keys for different salt/info', () => {
    const ikm = new Uint8Array(32).fill(3);
    const a = deriveKey(ikm, 'tapbudget-aek', new Uint8Array(16).fill(1));
    const b = deriveKey(ikm, 'tapbudget-aek', new Uint8Array(16).fill(2));
    const c = deriveKey(ikm, 'tapbudget-sdk', new Uint8Array(16).fill(1));
    expect(bytesToHexString(a)).not.toBe(bytesToHexString(b));
    expect(bytesToHexString(a)).not.toBe(bytesToHexString(c));
  });

  it('round-trips string encryption', () => {
    const key = new Uint8Array(32).fill(5);
    const serialized = encryptToString(key, 'some sensitive note');
    expect(serialized.split('.')).toHaveLength(3);
    expect(decryptFromString(key, serialized)).toBe('some sensitive note');
  });

  it('hashes PIN with PBKDF2 deterministically for same salt', () => {
    const salt = new Uint8Array(16).fill(2);
    const a = pbkdf2Sha256('1234', salt, 1000);
    const b = pbkdf2Sha256('1234', salt, 1000);
    expect(bytesToHexString(a)).toBe(bytesToHexString(b));
    const wrong = pbkdf2Sha256('4321', salt, 1000);
    expect(bytesToHexString(a)).not.toBe(bytesToHexString(wrong));
  });

  it('produces unique salts per hash', () => {
    const a = pbkdf2Sha256('1234', new Uint8Array(16).fill(0), 1000);
    const b = pbkdf2Sha256('1234', new Uint8Array(16).fill(1), 1000);
    expect(bytesToHexString(a)).not.toBe(bytesToHexString(b));
  });

  it('round-trips base64', () => {
    const bytes = new Uint8Array([0, 1, 2, 255, 128, 64]);
    const encoded = bytesToBase64(bytes);
    const decoded = base64ToBytes(encoded);
    expect(Array.from(decoded)).toEqual(Array.from(bytes));
  });

  it('compares bytes in constant time', () => {
    expect(constantTimeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(constantTimeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(constantTimeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false);
  });
});
