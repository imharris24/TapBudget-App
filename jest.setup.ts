import '@testing-library/react-native';
import type { ReactNode } from 'react';

jest.mock('expo-sqlite');
jest.mock('expo-secure-store');
jest.mock('expo-local-authentication');
jest.mock('expo-notifications');
jest.mock('expo-crypto');
jest.mock('expo-file-system');
jest.mock('expo-sharing');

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
