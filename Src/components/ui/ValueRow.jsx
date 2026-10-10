import { Row, Column, Text, Spacer } from '@expo/ui';
import AppIcon from './AppIcon';
import Colors from '../../constants/colors';
import { typeProp, withColor, spaceProp } from './tokens';

/**
 * Settings/list value row (`DESIGN.md` §5.x): `[icon?] [label + subtitle] …… [value] [chevron?]`.
 * Native section — renders inside the root `Host`; whole row is the hit target.
 *
 * @param {object} props
 * @param {keyof import('./AppIcon').default} [props.icon] Logical icon (native glyph).
 * @param {string} props.label
 * @param {string} [props.subtitle]
 * @param {string} [props.value] Trailing value text (e.g. `USD ($)`).
 * @param {number} [props.valueNumberOfLines=1] Max lines for the trailing value (notes/dates may need 2+).
 * @param {import('react-native').ColorValue} [props.valueColor] Overrides the trailing value text color.
 * @param {import('react').ReactNode} [props.trailing] Extra node after the value (copy button, switch…).
 * @param {boolean} [props.chevron=false] Trailing disclosure chevron.
 * @param {() => void} [props.onPress]
 * @param {boolean} [props.disabled=false]
 */
export default function ValueRow({
  icon,
  label,
  subtitle,
  value,
  valueNumberOfLines = 1,
  valueColor,
  trailing,
  chevron = false,
  onPress,
  disabled = false,
  testID,
}) {
  return (
    <Row
      alignment="center"
      spacing={spaceProp.sm}
      style={{
        minHeight: subtitle ? 56 : 44,
        paddingHorizontal: spaceProp.md,
        paddingVertical: spaceProp.xs,
        backgroundColor: Colors.surface,
        borderRadius: spaceProp.sm,
        opacity: disabled ? 0.45 : 1,
      }}
      onPress={disabled ? undefined : onPress}
      testID={testID}
    >
      {icon ? <AppIcon name={icon} size={20} color={Colors.primary} native /> : null}
      <Column spacing={spaceProp.xxs}>
        <Text textStyle={withColor(typeProp.bodyMedium, Colors.textPrimary)}>{label}</Text>
        {subtitle ? (
          <Text textStyle={withColor(typeProp.label, Colors.textSecondary)} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </Column>
      <Spacer flexible />
      {value ? (
        <Text
          textStyle={withColor(typeProp.label, valueColor ?? Colors.textSecondary)}
          numberOfLines={valueNumberOfLines}
        >
          {value}
        </Text>
      ) : null}
      {trailing ?? null}
      {chevron ? <AppIcon name="forward" size={18} color={Colors.textSecondary} native /> : null}
    </Row>
  );
}
