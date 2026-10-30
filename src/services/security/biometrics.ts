import * as LocalAuthentication from 'expo-local-authentication';

import { settingsRepository } from '@/db/repositories';

const BIOMETRIC_ENABLED_KEY = 'security.biometric.enabled';

export async function isBiometricHardwareAvailable(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) {
    return false;
  }
  return LocalAuthentication.isEnrolledAsync();
}

export async function authenticateBiometric(reason = 'Unlock TapBudget'): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: 'Use PIN',
    disableDeviceFallback: false,
  });
  return result.success;
}

export async function isBiometricEnabled(): Promise<boolean> {
  const value = await settingsRepository.get(BIOMETRIC_ENABLED_KEY);
  return value === '1';
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await settingsRepository.set(BIOMETRIC_ENABLED_KEY, enabled ? '1' : '0');
}

export async function canUseBiometric(): Promise<boolean> {
  const hardware = await isBiometricHardwareAvailable();
  const enabled = await isBiometricEnabled();
  return hardware && enabled;
}
