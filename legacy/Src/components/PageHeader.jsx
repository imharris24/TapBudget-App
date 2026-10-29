import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';

const PageHeader = ({ title, showBackArrow = false, onBackPress, rightIcon, onRightPress, rightAccessibilityLabel = 'More options', compact = false }) => {
  return (
    <View style={styles.header}>
      {showBackArrow && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBackPress}
          activeOpacity={0.7}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <View style={styles.backButtonInner}>
            <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
          </View>
        </TouchableOpacity>
      )}
      <Text style={[styles.headerTitle, compact && styles.headerTitleCompact, (showBackArrow || rightIcon) && styles.headerTitleFlex]} numberOfLines={1} ellipsizeMode="tail">{title}</Text>
      {rightIcon && (
        <TouchableOpacity
          style={styles.rightButton}
          onPress={onRightPress}
          activeOpacity={0.7}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={rightAccessibilityLabel}
        >
          <View style={styles.rightButtonInner}>
            <Ionicons name={rightIcon} size={22} color={Colors.textPrimary} />
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: Platform.OS === 'ios' ? theme.spacing.xs + 2 : theme.spacing.lg - 2,
    paddingBottom: theme.spacing.lg - 2,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: theme.spacing.sm + 2,
  },
  backButtonInner: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  headerTitle: {
    fontSize: theme.typography.title.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  headerTitleCompact: {
    fontSize: theme.typography.heading.fontSize,
  },
  headerTitleFlex: {
    flex: 1,
  },
  rightButton: {
    marginLeft: theme.spacing.sm + 2,
  },
  rightButtonInner: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
});

export default PageHeader;