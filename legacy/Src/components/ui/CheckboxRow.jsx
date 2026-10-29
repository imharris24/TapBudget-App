import { Row, Column, Text, Checkbox, Spacer } from '@expo/ui';
import Colors from '../../constants/colors';
import { typeProp, withColor, spaceProp } from './tokens';

/**
 * Settings-style checkbox row (`DESIGN.md` §5.5) — same anatomy as `SwitchRow`
 * with a trailing `Checkbox`. Stack several for multi-select groups (reminder
 * days); each row is ≥ 44pt tall.
 *
 * Native section: renders inside the root `Host`.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.subtitle]
 * @param {boolean} props.checked
 * @param {(value: boolean) => void} props.onCheckedChange
 * @param {boolean} [props.disabled]
 */
export default function CheckboxRow({
  label,
  subtitle,
  checked,
  onCheckedChange,
  disabled = false,
  testID,
}) {
  return (
    <Row
      alignment="center"
      spacing={spaceProp.sm}
      style={{
        height: subtitle ? 56 : 44,
        paddingHorizontal: spaceProp.md,
        backgroundColor: Colors.surface,
        borderRadius: spaceProp.sm,
      }}
      onPress={disabled ? undefined : () => onCheckedChange(!checked)}
      testID={testID}
    >
      <Column spacing={spaceProp.xxs}>
        <Text textStyle={withColor(typeProp.bodyMedium, Colors.textPrimary)}>{label}</Text>
        {subtitle ? (
          <Text textStyle={withColor(typeProp.label, Colors.textSecondary)}>{subtitle}</Text>
        ) : null}
      </Column>
      <Spacer flexible />
      <Checkbox value={checked} onValueChange={onCheckedChange} disabled={disabled} />
    </Row>
  );
}
