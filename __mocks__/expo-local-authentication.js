module.exports = {
  hasHardwareAsync: jest.fn(async () => false),
  isEnrolledAsync: jest.fn(async () => false),
  authenticateAsync: jest.fn(async () => ({ success: false })),
  supportedAuthenticationTypesAsync: jest.fn(async () => []),
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2 },
};
