import {
  isBiometricHardwareAvailable,
  authenticateBiometric,
  isBiometricEnabled,
  canUseBiometric,
} from '../biometrics';

describe('biometrics service', () => {
  it('reports no hardware by default (mock)', async () => {
    expect(await isBiometricHardwareAvailable()).toBe(false);
  });

  it('returns failed authentication (mock)', async () => {
    expect(await authenticateBiometric()).toBe(false);
  });

  it('is disabled when no hardware', async () => {
    expect(await isBiometricEnabled()).toBe(false);
    expect(await canUseBiometric()).toBe(false);
  });
});
