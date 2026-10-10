import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';

const SECURITY_KEY = 'tapbudget.security';
const PIN_KEY = 'tapbudget.pin';
const LAST_AUTH_KEY = 'tapbudget.lastAuth';

export const DEFAULT_PIN_LENGTH = 4;
export const MAX_PIN_LENGTH = 6;

const toHex = (bytes) =>
  Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const generateSalt = async () => {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return toHex(bytes);
};

const hashPin = async (pin, salt) => {
  let hash = `${salt}:${pin}`;
  for (let i = 0; i < 10; i++) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${hash}:${salt}:${i}`
    );
  }
  return hash;
};

const readJson = async (key) => {
  try {
    const raw = await SecureStore.getItemAsync(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
};

const writeJson = async (key, value) => {
  try {
    await SecureStore.setItemAsync(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
};

export const getSecurityState = async () => {
  const state = await readJson(SECURITY_KEY);
  return {
    pinEnabled: !!(state && state.pinEnabled),
    biometricEnabled: !!(state && state.biometricEnabled),
  };
};

const setSecurityState = async (state) => writeJson(SECURITY_KEY, state);

export const isPinEnabled = async () => {
  const state = await getSecurityState();
  return state.pinEnabled;
};

export const isBiometricEnabled = async () => {
  const state = await getSecurityState();
  return state.biometricEnabled;
};

export const getPinLength = async () => {
  const pin = await readJson(PIN_KEY);
  if (!pin || !pin.length) return DEFAULT_PIN_LENGTH;
  return Math.min(MAX_PIN_LENGTH, Math.max(DEFAULT_PIN_LENGTH, pin.length));
};

export const setPin = async (pin) => {
  const salt = await generateSalt();
  const hash = await hashPin(pin, salt);
  await writeJson(PIN_KEY, { salt, hash, length: pin.length });
  await setSecurityState({ pinEnabled: true, biometricEnabled: false });
};

export const changePin = async (newPin) => {
  const salt = await generateSalt();
  const hash = await hashPin(newPin, salt);
  await writeJson(PIN_KEY, { salt, hash, length: newPin.length });
};

const timingSafeEqual = (a, b) => {
  const left = String(a);
  const right = String(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
};

export const verifyPin = async (pin) => {
  const stored = await readJson(PIN_KEY);
  if (!stored || !stored.salt || !stored.hash) return false;
  const candidate = await hashPin(pin, stored.salt);
  return timingSafeEqual(candidate, stored.hash);
};

export const clearPin = async () => {
  // Delete the stored hash first — the "PIN disabled" flag may only be
  // written once the hash is really gone, otherwise a failed deletion would
  // leave the app claiming the PIN is off while the hash still exists.
  await SecureStore.deleteItemAsync(PIN_KEY);
  const updated = await setSecurityState({ pinEnabled: false, biometricEnabled: false });
  if (updated === false) {
    throw new Error('clearPin: failed to update security state');
  }
  return true;
};

export const enableBiometric = async () => {
  const state = await getSecurityState();
  return setSecurityState({ ...state, biometricEnabled: true });
};

export const disableBiometric = async () => {
  const state = await getSecurityState();
  return setSecurityState({ ...state, biometricEnabled: false });
};

export const isBiometricAvailable = async () => {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) return false;
    return true;
  } catch (_) {
    return false;
  }
};

export const getBiometricLabel = async () => {
  try {
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return 'Face ID';
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return 'Fingerprint';
    }
    if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      return 'Iris';
    }
  } catch (_) {}
  return 'Biometrics';
};

export const getLastAuthenticatedAt = async () => {
  try {
    const raw = await SecureStore.getItemAsync(LAST_AUTH_KEY);
    if (!raw) return null;
    return parseInt(raw, 10);
  } catch (_) {
    return null;
  }
};

export const setLastAuthenticatedAt = async (timestamp) => {
  try {
    await SecureStore.setItemAsync(LAST_AUTH_KEY, String(timestamp));
  } catch (_) {}
};

export const authenticateBiometric = async () => {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock TapBudget',
      cancelLabel: 'Use PIN',
      fallbackLabel: 'Use PIN',
      disableDeviceFallback: false,
    });
    return !!result.success;
  } catch (_) {
    return false;
  }
};
