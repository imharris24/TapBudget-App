import { View, ScrollView, StyleSheet } from 'react-native';
import PageHeader from '../PageHeader';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';

/**
 * Standard screen scaffold (`ROADMAP` Phase 1).
 *
 * Slots: `header` (or `title`/`onBackPress` → `PageHeader`), scrollable body,
 * optional pinned `footer`.
 *
 * Safe-area ownership (DESIGN H5): the app-level `SafeAreaView` in
 * `app/_layout.jsx` still applies the insets, so this scaffold deliberately
 * adds none — never wrap screen content in another `SafeAreaView`.
 * Native content renders inside the single root `Host` from `components/ui/Host`.
 *
 * @param {object} props
 * @param {string} [props.title] Renders `PageHeader` when no custom `header` is given.
 * @param {boolean} [props.showBackArrow=false]
 * @param {() => void} [props.onBackPress]
 * @param {string} [props.rightIcon] Ionicons name for the trailing header action.
 * @param {() => void} [props.onRightPress]
 * @param {string} [props.rightAccessibilityLabel] TalkBack/VoiceOver name for the trailing header action.
 * @param {boolean} [props.compact]
 * @param {import('react').ReactNode} [props.header] Replaces the default header entirely.
 * @param {boolean} [props.scroll=true]
 * @param {import('react').ReactNode} [props.footer] Pinned below the body (save bars).
 * @param {import('react-native').StyleProp<import('react-native').ViewStyle>} [props.contentContainerStyle]
 * @param {import('react').RefObject<import('react-native').ScrollView>} [props.scrollViewRef] Access to the body (e.g. scroll-to-top on validation errors).
 * @param {import('react').ReactElement} [props.refreshControl] Pull-to-refresh control for the body ScrollView.
 */
export default function Screen({
  title,
  showBackArrow = false,
  onBackPress,
  rightIcon,
  onRightPress,
  rightAccessibilityLabel,
  compact = false,
  header,
  scroll = true,
  footer,
  children,
  contentContainerStyle,
  scrollViewRef,
  refreshControl,
  style,
}) {
  const resolvedHeader =
    header !== undefined ? header : title ? (
      <PageHeader
        title={title}
        showBackArrow={showBackArrow}
        onBackPress={onBackPress}
        rightIcon={rightIcon}
        onRightPress={onRightPress}
        rightAccessibilityLabel={rightAccessibilityLabel}
        compact={compact}
      />
    ) : null;

  return (
    <View style={[styles.root, style]}>
      {resolvedHeader}
      {scroll ? (
        <ScrollView
          ref={scrollViewRef}
          style={styles.body}
          contentContainerStyle={[styles.content, contentContainerStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.body, styles.content, contentContainerStyle]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  body: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.xxxl,
  },
  footer: {
    paddingHorizontal: theme.spacing.xxl,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
    backgroundColor: Colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(15,23,42,0.06)',
  },
});
