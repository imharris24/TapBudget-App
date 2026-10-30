import '@testing-library/react-native';

jest.mock('expo-sqlite');
jest.mock('expo-secure-store');
jest.mock('expo-local-authentication');
jest.mock('expo-notifications');
jest.mock('expo-crypto');
jest.mock('expo-file-system');
jest.mock('expo-sharing');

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
