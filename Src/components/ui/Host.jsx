import { Host as ExpoUIHost } from '@expo/ui';
import Colors from '../../constants/colors';

/**
 * Root native UI host for TapBudget.
 *
 * The app is light-only, so the native (SwiftUI / Jetpack Compose) subtree is
 * forced to the light color scheme and seeded with the brand primary so native
 * controls pick up a matching Material / SwiftUI theme.
 *
 * `ignoreSafeArea="all"` keeps the RN `SafeAreaView` in `app/_layout.jsx` as
 * the single source of truth for insets — native children sit inside the
 * already-inset RN frame, so letting the Host inset them again would double-pad.
 *
 * @param {import('react-native').ViewProps & { children?: import('react').ReactNode }} props
 */
export default function Host({ children, ...props }) {
  return (
    <ExpoUIHost
      colorScheme="light"
      seedColor={Colors.primary}
      ignoreSafeArea="all"
      {...props}
    >
      {children}
    </ExpoUIHost>
  );
}
