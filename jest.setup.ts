import '@testing-library/react-native';
import type { ReactNode } from 'react';

jest.mock('expo-sqlite');
jest.mock('expo-secure-store');
jest.mock('expo-local-authentication');
jest.mock('expo-notifications');
jest.mock('expo-crypto');
jest.mock('expo-haptics');
jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(() => Promise.resolve()),
  allowScreenCaptureAsync: jest.fn(() => Promise.resolve()),
  usePreventScreenCapture: jest.fn(),
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('expo-file-system');
jest.mock('expo-sharing');
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(),
    getCustomerInfo: jest.fn(),
    setLogLevel: jest.fn(),
    presentCodeRedemptionSheet: jest.fn(),
  },
}));

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  const createIcon = (name: string) => {
    const Icon = (props: Record<string, unknown>) =>
      React.createElement(View, { ...props, accessibilityLabel: name });
    Icon.displayName = name;
    return Icon;
  };
  return new Proxy(
    {},
    {
      get: (_target, prop) => createIcon(String(prop)),
    },
  );
});

jest.mock('expo-router', () => {
  const Stub = ({ children }: { children?: ReactNode }) => children ?? null;
  const router = {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
    dismiss: jest.fn(),
  };
  return {
    useRouter: () => router,
    useLocalSearchParams: () => ({}),
    usePathname: () => '/',
    useSegments: () => [],
    router,
    Stack: Stub,
    Tabs: Stub,
    Slot: Stub,
    Link: Stub,
    Redirect: Stub,
  };
});

beforeAll(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {
    throw new Error('Unexpected console.error');
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});
