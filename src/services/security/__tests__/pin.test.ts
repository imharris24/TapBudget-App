import { createPinService, computeLockoutMs, DEFAULT_PIN_OPTIONS } from '../pin';
import { useAppLockStore } from '../lock';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    get: async (key: string) => (map.has(key) ? (map.get(key) as string) : null),
    set: async (key: string, value: string) => {
      map.set(key, value);
    },
    remove: async (key: string) => {
      map.delete(key);
    },
  };
}

const FAST_OPTIONS = {
  ...DEFAULT_PIN_OPTIONS,
  iterations: 1000,
  maxAttempts: 3,
  lockBaseMs: 1000,
  lockMaxMs: 8000,
  lockoutAttempts: 5,
  lockoutDurationMs: 24 * 60 * 60 * 1000,
};

describe('pin service', () => {
  it('sets up and verifies a PIN', async () => {
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    expect(await service.hasPin()).toBe(false);
    await service.setupPin('1234');
    expect(await service.hasPin()).toBe(true);

    const ok = await service.verifyPin('1234');
    expect(ok).toEqual({ success: true });
  });

  it('rejects a wrong PIN', async () => {
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    await service.setupPin('1234');
    const result = await service.verifyPin('9999');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe('invalid');
      expect(result.attempts).toBe(1);
    }
  });

  it('locks after max attempts with exponential backoff', async () => {
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    await service.setupPin('1234');

    for (let i = 0; i < 3; i += 1) {
      await service.verifyPin('0000');
    }
    expect(await service.isLocked()).toBe(true);

    const lockedResult = await service.verifyPin('1234');
    expect(lockedResult.success).toBe(false);
    if (!lockedResult.success) {
      expect(lockedResult.reason).toBe('locked');
      expect(lockedResult.retryAfter).toBeGreaterThan(0);
    }
  });

  it('locks for 24h after reaching lockout attempts across retries', async () => {
    jest.useFakeTimers();
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    await service.setupPin('1234');

    await service.verifyPin('0000');
    await service.verifyPin('0000');
    await service.verifyPin('0000');
    expect(await service.isLocked()).toBe(true);

    jest.advanceTimersByTime(1100);
    const r4 = await service.verifyPin('0000');
    expect(r4.success).toBe(false);

    jest.advanceTimersByTime(2100);
    const r5 = await service.verifyPin('0000');
    expect(r5.success).toBe(false);

    const state = await service.getLockout();
    expect(state.attempts).toBe(5);
    expect(state.lockedUntil).toBeGreaterThan(Date.now() + 23 * 60 * 60 * 1000);
    jest.useRealTimers();
  });

  it('resets attempts after a successful verification', async () => {
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    await service.setupPin('1234');
    await service.verifyPin('0000');
    await service.verifyPin('1234');
    expect((await service.getLockout()).attempts).toBe(0);
  });

  it('changes the PIN only with the correct old PIN', async () => {
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    await service.setupPin('1234');
    expect(await service.changePin('0000', '5678')).toBe(false);
    expect(await service.changePin('1234', '5678')).toBe(true);
    expect((await service.verifyPin('5678')).success).toBe(true);
  });

  it('disables the PIN', async () => {
    const storage = memoryStorage();
    const service = createPinService(storage, FAST_OPTIONS);
    await service.setupPin('1234');
    await service.disablePin();
    expect(await service.hasPin()).toBe(false);
    const result = await service.verifyPin('1234');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe('not-set');
    }
  });

  it('rejects invalid PINs', async () => {
    expect(serviceValidate('123')).toBe(false);
    expect(serviceValidate('1234567')).toBe(false);
    expect(serviceValidate('12ab')).toBe(false);
    expect(serviceValidate('1234')).toBe(true);
    expect(serviceValidate('123456')).toBe(true);
  });

  it('computes lockout durations', () => {
    expect(computeLockoutMs(FAST_OPTIONS, 1)).toBe(0);
    expect(computeLockoutMs(FAST_OPTIONS, 3)).toBe(1000);
    expect(computeLockoutMs(FAST_OPTIONS, 4)).toBe(2000);
    expect(computeLockoutMs(FAST_OPTIONS, 5)).toBe(24 * 60 * 60 * 1000);
  });
});

function serviceValidate(pin: string): boolean {
  return createPinService(memoryStorage(), FAST_OPTIONS).validatePin(pin);
}

describe('app lock store', () => {
  it('locks and unlocks', () => {
    const store = useAppLockStore.getState();
    expect(store.isLocked).toBe(false);
    store.lock('manual');
    expect(useAppLockStore.getState().isLocked).toBe(true);
    expect(useAppLockStore.getState().lockReason).toBe('manual');
    useAppLockStore.getState().unlock();
    expect(useAppLockStore.getState().isLocked).toBe(false);
  });

  it('locks after idle timeout', () => {
    const state = useAppLockStore.getState();
    state.registerActivity();
    const locked = useAppLockStore.getState().maybeLockAfterIdle(0);
    expect(locked).toBe(true);
    expect(useAppLockStore.getState().isLocked).toBe(true);
    expect(useAppLockStore.getState().lockReason).toBe('timeout');
    useAppLockStore.getState().unlock();
  });

  it('does not lock before the idle timeout elapses', () => {
    const state = useAppLockStore.getState();
    state.registerActivity();
    const locked = useAppLockStore.getState().maybeLockAfterIdle(60_000);
    expect(locked).toBe(false);
  });
});
