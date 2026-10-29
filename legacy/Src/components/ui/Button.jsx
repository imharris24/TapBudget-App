import { Platform } from 'react-native';
import { Button as ExpoButton, Text as ExpoText } from '@expo/ui';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { typeProp, withColor, hairline } from './tokens';

const Spinner =
  Platform.OS === 'ios'
    ? require('@expo/ui/swift-ui').ProgressView
    : require('@expo/ui/jetpack-compose').LoadingIndicator;

const fullWidthModifier =
  Platform.OS === 'ios'
    ? require('@expo/ui/swift-ui/modifiers').frame({ maxWidth: 10000 })
    : require('@expo/ui/jetpack-compose/modifiers').fillMaxWidth();

const VARIANTS = {
  primary: { native: 'filled', background: Colors.primary, label: '#FFFFFF', border: null },
  secondary: { native: 'filled', background: Colors.surface, label: Colors.primaryDark, border: hairline },
  ghost: { native: 'text', background: 'transparent', label: Colors.primaryDark, border: null },
  destructive: { native: 'filled', background: Colors.error, label: '#FFFFFF', border: null },
  onBrand: { native: 'filled', background: Colors.surface, label: Colors.primaryDark, border: null },
};

/**
 * Native button (`@expo/ui` `Button`) with TapBudget's variants.
 *
 * @param {object} props
 * @param {string} [props.label] Button label (string children are rendered natively).
 * @param {() => void} [props.onPress]
 * @param {'primary'|'secondary'|'ghost'|'destructive'|'onBrand'} [props.variant]
 * @param {'lg'|'sm'} [props.size]
 * @param {boolean} [props.disabled] `textDisabled` on `borderLight`.
 * @param {boolean} [props.loading] Replaces the label with an indeterminate spinner; keeps width, disables presses.
 * @param {boolean} [props.fullWidth] Fills the available width (cards/forms); use `fullWidth` inside cards, content width in headers.
 */
export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  loading = false,
  fullWidth = false,
  testID,
  style,
  children,
}) {
  const v = VARIANTS[variant] ?? VARIANTS.primary;
  const isDisabled = disabled || loading;

  const background = isDisabled && v.native === 'filled' ? Colors.borderLight : v.background;
  const labelColor = isDisabled ? Colors.textDisabled : v.label;
  const borderColor = isDisabled && v.border ? Colors.border : v.border;

  const boxStyle = {
    backgroundColor: background,
    borderRadius: theme.radius.pill,
    paddingVertical: size === 'sm' ? theme.spacing.sm : theme.spacing.lg,
    paddingHorizontal: size === 'sm' ? theme.spacing.md : theme.spacing.xl,
    ...(size === 'sm' ? { minHeight: 44 } : null),
    ...(borderColor ? { borderWidth: 1.5, borderColor } : null),
    ...style,
  };

  const textStyle = withColor(size === 'sm' ? typeProp.caption : typeProp.button, labelColor);

  const content = loading ? (
    <Spinner color={labelColor} />
  ) : children ? (
    children
  ) : (
    <ExpoText textStyle={textStyle}>{label ?? ''}</ExpoText>
  );

  return (
    <ExpoButton
      onPress={onPress}
      variant={v.native}
      style={boxStyle}
      disabled={isDisabled}
      modifiers={fullWidth ? [fullWidthModifier] : undefined}
      testID={testID}
    >
      {content}
    </ExpoButton>
  );
}
