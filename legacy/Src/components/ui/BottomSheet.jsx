import { View, Text, StyleSheet } from 'react-native';
import { BottomSheet as ExpoBottomSheet } from '@expo/ui';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';

/**
 * Native bottom sheet (`DESIGN.md` §5.12) for pickers and filters: optional
 * pinned title, content below, dismisses on back/scrim.
 *
 * The sheet's content area is **React Native** on every platform (per
 * `@expo/ui`), so the chrome here is RN — pass RN children, and only nest a
 * native `List`/`Column` if you have confirmed it renders inside the sheet.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onDismiss
 * @param {string} [props.title]
 * @param {import('react').ReactNode} props.children
 * @param {Array<'half'|'full'|{fraction: number}|{height: number}>} [props.snapPoints]
 */
export default function BottomSheet({
  visible,
  onDismiss,
  title,
  children,
  snapPoints,
  testID,
}) {
  return (
    <ExpoBottomSheet
      isPresented={visible}
      onDismiss={onDismiss}
      snapPoints={snapPoints}
      showDragIndicator
      containerColor={Colors.surface}
      shouldDismissOnBackPress
      shouldDismissOnClickOutside
      testID={testID}
    >
      <View style={styles.content}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {children}
      </View>
    </ExpoBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: theme.typography.subheading.fontWeight,
    color: Colors.textPrimary,
  },
});
