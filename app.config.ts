import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'TapBudget',
  slug: 'tapbudget',
  version: '1.0.0',
  scheme: 'tapbudget',
  userInterfaceStyle: 'automatic',
  ios: {
    ...config.ios,
    supportsTablet: true,
    bundleIdentifier: 'com.tapbudget.app',
  },
  android: {
    ...config.android,
    package: 'com.tapbudget.app',
    adaptiveIcon: {
      backgroundColor: '#FF8A5C',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [...(config.plugins ?? []), 'expo-local-authentication', 'expo-notifications'],
  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID,
    },
    rcApiKey: process.env.EXPO_PUBLIC_RC_API_KEY,
    syncUrl: process.env.EXPO_PUBLIC_SYNC_URL,
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  },
});
