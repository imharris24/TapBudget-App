import {
  base64ToBytes,
  bytesToBase64,
  bytesToHexString,
  constantTimeEqual,
  hexStringToBytes,
  pbkdf2Sha256,
  randomBytes,
} from '@/lib/crypto';
import { settingsRepository } from '@/db/repositories';

export const PIN_MIN_LENGTH = 4;
export const PIN_MAX_LENGTH = 6;

export interface PinOptions {
  iterations: number;
  maxAttempts: number;
  lockBaseMs: number;
  lockMaxMs: number;
  lockoutAttempts: number;
  lockoutDurationMs: number;
}

export const DEFAULT_PIN_OPTIONS: PinOptions = {
  iterations: 50_000,
  maxAttempts: 5,
  lockBaseMs: 30_000,
  lockMaxMs: 300_000,
  lockoutAttempts: 10,
  lockoutDurationMs: 24 * 60 * 60 * 1000,
};

const PIN_RECORD_KEY = 'security.pin.record';
const PIN_ATTEMPTS_KEY = 'security.pin.attempts';

export interface PinRecord {
  salt: string;
  hash: string;
  iterations: number;
}

export interface PinAttemptState {
  attempts: number;
  lockedUntil: number | null;
}

export type VerifyResult =
  | { success: true }
  | { success: false; reason: 'not-set' | 'locked' | 'invalid'; retryAfter?: number; attempts?: number };

export interface PinStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export function validatePin(pin: string): boolean {
  if (!/^\d+$/.test(pin)) {
    return false;
  }
  return pin.length >= PIN_MIN_LENGTH && pin.length <= PIN_MAX_LENGTH;
}

export function computeLockoutMs(options: PinOptions, attempts: number): number {
  if (attempts >= options.lockoutAttempts) {
    return options.lockoutDurationMs;
  }
  if (attempts < options.maxAttempts) {
    return 0;
  }
  const exp = attempts - options.maxAttempts;
  const backoff = options.lockBaseMs * 2 ** exp;
  return Math.min(backoff, options.lockMaxMs);
}

export function createPinService(storage: PinStorage, options: PinOptions = DEFAULT_PIN_OPTIONS) {
  async function getRecord(): Promise<PinRecord | null> {
    const raw = await storage.get(PIN_RECORD_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as PinRecord;
    } catch {
      return null;
    }
  }

  async function setRecord(record: PinRecord): Promise<void> {
    await storage.set(PIN_RECORD_KEY, JSON.stringify(record));
  }

  async function getAttempts(): Promise<PinAttemptState> {
    const raw = await storage.get(PIN_ATTEMPTS_KEY);
    if (!raw) {
      return { attempts: 0, lockedUntil: null };
    }
    try {
      const parsed = JSON.parse(raw) as PinAttemptState;
      return { attempts: parsed.attempts ?? 0, lockedUntil: parsed.lockedUntil ?? null };
    } catch {
      return { attempts: 0, lockedUntil: null };
    }
  }

  async function setAttempts(state: PinAttemptState): Promise<void> {
    await storage.set(PIN_ATTEMPTS_KEY, JSON.stringify(state));
  }

  async function hasPin(): Promise<boolean> {
    return (await getRecord()) !== null;
  }

  async function setupPin(pin: string): Promise<void> {
    if (!validatePin(pin)) {
      throw new Error('PIN must be 4-6 digits');
    }
    const salt = randomBytes(16);
    const hash = pbkdf2Sha256(pin, salt, options.iterations);
    await setRecord({
      salt: bytesToBase64(salt),
      hash: bytesToHexString(hash),
      iterations: options.iterations,
    });
    await setAttempts({ attempts: 0, lockedUntil: null });
  }

  async function changePin(oldPin: string, newPin: string): Promise<boolean> {
    const verify = await verifyPin(oldPin);
    if (!verify.success) {
      return false;
    }
    await setupPin(newPin);
    return true;
  }

  async function disablePin(): Promise<void> {
    await storage.remove(PIN_RECORD_KEY);
    await storage.remove(PIN_ATTEMPTS_KEY);
  }

  async function getLockout(): Promise<PinAttemptState> {
    return getAttempts();
  }

  async function isLocked(): Promise<boolean> {
    const state = await getAttempts();
    return state.lockedUntil !== null && state.lockedUntil > Date.now();
  }

  async function recordFailedAttempt(): Promise<PinAttemptState> {
    const state = await getAttempts();
    const attempts = state.attempts + 1;
    const lockMs = computeLockoutMs(options, attempts);
    const next: PinAttemptState = {
      attempts,
      lockedUntil: lockMs > 0 ? Date.now() + lockMs : state.lockedUntil && state.lockedUntil > Date.now() ? state.lockedUntil : null,
    };
    await setAttempts(next);
    return next;
  }

  async function resetAttempts(): Promise<void> {
    await setAttempts({ attempts: 0, lockedUntil: null });
  }

  async function verifyPin(pin: string): Promise<VerifyResult> {
    const lockout = await getLockout();
    if (lockout.lockedUntil && lockout.lockedUntil > Date.now()) {
      return {
        success: false,
        reason: 'locked',
        retryAfter: lockout.lockedUntil - Date.now(),
      };
    }

    const record = await getRecord();
    if (!record) {
      return { success: false, reason: 'not-set' };
    }

    const salt = base64ToBytes(record.salt);
    const computed = pbkdf2Sha256(pin, salt, record.iterations);
    if (constantTimeEqual(computed, hexStringToBytes(record.hash))) {
      await resetAttempts();
      return { success: true };
    }

    const failed = await recordFailedAttempt();
    const lockedUntil = failed.lockedUntil && failed.lockedUntil > Date.now() ? failed.lockedUntil : undefined;
    return {
      success: false,
      reason: 'invalid',
      attempts: failed.attempts,
      retryAfter: lockedUntil ? lockedUntil - Date.now() : undefined,
    };
  }

  return {
    hasPin,
    setupPin,
    changePin,
    disablePin,
    verifyPin,
    getLockout,
    isLocked,
    resetAttempts,
    validatePin,
  };
}

const settingsStorage: PinStorage = {
  get: (key) => settingsRepository.get(key),
  set: (key, value) => settingsRepository.set(key, value),
  remove: (key) => settingsRepository.remove(key),
};

export const pinService = createPinService(settingsStorage);

export type PinService = ReturnType<typeof createPinService>;
