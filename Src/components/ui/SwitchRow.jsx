import { Row, Column, Text, Switch, Spacer } from '@expo/ui';
import Colors from '../../constants/colors';
import { typeProp, withColor, spaceProp } from './tokens';

/**
 * Settings-style switch row (`DESIGN.md` §5.4): `[label (+subtitle) … Switch]`.
 * Whole row is the hit target (≥ 44pt); trailing control only — no chevron.
 * Native section: renders inside the root `Host`.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.subtitle]
 * @param {boolean} props.value
 * @param {(value: boolean) => void} props.onValueChange
 * @param {boolean} [props.disabled]
 */
export default function SwitchRow({
  label,
  subtitle,
  value,
  onValueChange,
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
      onPress={disabled ? undefined : () => onValueChange(!value)}
      testID={testID}
    >
      <Column spacing={spaceProp.xxs}>
        <Text textStyle={withColor(typeProp.bodyMedium, Colors.textPrimary)}>{label}</Text>
        {subtitle ? (
          <Text textStyle={withColor(typeProp.label, Colors.textSecondary)}>{subtitle}</Text>
        ) : null}
      </Column>
      <Spacer flexible />
      <Switch value={value} onValueChange={onValueChange} disabled={disabled} />
    </Row>
  );
}
