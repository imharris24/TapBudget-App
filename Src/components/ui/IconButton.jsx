import { TouchableOpacity, StyleSheet, View } from 'react-native';
import AppIcon from './AppIcon';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { hairline } from './tokens';

/**
 * Icon-only button (brand / React Native layer) — the 40×40 rounded square used
 * by page headers and card actions (`DESIGN.md` §5.8).
 *
 * Icon-only controls always require an `accessibilityLabel`.
 *
 * @param {object} props
 * @param {string} props.name Logical icon name (see `AppIcon`).
 * @param {number} [props.size] Design-unit icon size (default 20).
 * @param {() => void} [props.onPress]
 * @param {string} props.accessibilityLabel Screen-reader label.
 * @param {'surface'|'plain'|'primary'} [props.variant]
 */
export default function IconButton({
  name,
  size = 20,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  color,
  hitSlop = 8,
  style,
  disabled = false,
}) {
  const glyphColor =
    color ?? (variant === 'primary' ? Colors.background : Colors.textPrimary);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || !onPress}
      activeOpacity={0.7}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={[styles.base, variantStyle(variant), disabled && styles.disabled, style]}
    >
      <View style={styles.icon}>
        <AppIcon name={name} size={size} color={glyphColor} />
      </View>
    </TouchableOpacity>
  );
}

const variantStyle = (variant) => {
  if (variant === 'plain') return styles.plain;
  if (variant === 'primary') return styles.primary;
  return styles.surface;
};

const styles = StyleSheet.create({
  base: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surface: {
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: hairline,
    ...theme.shadow.sm,
  },
  plain: {
    backgroundColor: 'transparent',
  },
  primary: {
    backgroundColor: Colors.primary,
    ...theme.shadow.primary,
  },
  disabled: {
    opacity: 0.5,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
