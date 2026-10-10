import { useState } from 'react';
import { Platform, TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Picker } from '@expo/ui';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import AppIcon from './AppIcon';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { spaceProp, radiusProp } from './tokens';

const formatDate = (date) =>
  date
    ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '';

const formatTime = (date) =>
  date
    ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : '';

/**
 * Native field for choosing from options (`DESIGN.md` mapping: `PickerField`
 * wraps the universal `Picker`) or a date/time (`community/datetime-picker`).
 *
 * - `options` mode: compact native dropdown (`appearance="menu"`).
 * - `mode="date" | "time"`: tap the field to open the platform picker
 *   (Android dialog / iOS wheel).
 *
 * @param {object} props
 * @param {string} props.label Field label (uppercase).
 * @param {string|number|null} [props.value] Selected option value.
 * @param {(value: string|number) => void} [props.onValueChange]
 * @param {Array<{label: string, value: string|number}>} [props.options]
 * @param {'date'|'time'} [props.mode] Date/time mode — `value` is a `Date`.
 * @param {(value: Date) => void} [props.onDateChange]
 * @param {Date} [props.date] Current date (date/time mode).
 * @param {'menu'|'wheel'} [props.appearance='menu']
 * @param {string} [props.placeholder]
 * @param {string} [props.error]
 * @param {string} [props.helper]
 * @param {boolean} [props.enabled=true]
 */
export default function PickerField({
  label,
  value,
  onValueChange,
  options = [],
  mode,
  onDateChange,
  date,
  appearance = 'menu',
  placeholder = 'Select…',
  error,
  helper,
  enabled = true,
  testID,
}) {
  const [showPicker, setShowPicker] = useState(false);

  const labelColor = error ? Colors.errorDark : Colors.textSecondary;
  const isDateMode = mode === 'date' || mode === 'time';
  const selected = options.find((option) => option.value === value);
  const displayValue = isDateMode
    ? mode === 'time'
      ? formatTime(date)
      : formatDate(date)
    : selected
      ? selected.label
      : placeholder;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: labelColor }]}>{label.toUpperCase()}</Text>
      ) : null}

      {isDateMode ? (
        <>
          <TouchableOpacity
            style={[styles.field, error && styles.fieldError]}
            onPress={enabled ? () => setShowPicker(true) : undefined}
            disabled={!enabled}
            activeOpacity={0.7}
            testID={testID}
            accessibilityRole="button"
            accessibilityLabel={label}
          >
            <Text
              style={[
                styles.value,
                !date && { color: Colors.textMuted },
              ]}
              numberOfLines={1}
            >
              {displayValue || placeholder}
            </Text>
            <AppIcon name="chevronDown" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>

          {showPicker ? (
            <DateTimePicker
              value={date ?? new Date()}
              mode={mode}
              onValueChange={(event, nextDate) => {
                if (Platform.OS === 'android') setShowPicker(false);
                if (nextDate) onDateChange?.(nextDate);
              }}
              onDismiss={() => setShowPicker(false)}
            />
          ) : null}
        </>
      ) : (
          <View style={[styles.field, error && styles.fieldError]}>
            <Picker
              selectedValue={value ?? null}
              onValueChange={(nextValue) => onValueChange?.(nextValue)}
              appearance={appearance}
              enabled={enabled}
              testID={testID}
            >
              {options.map((option) => (
                <Picker.Item
                  key={String(option.value)}
                  label={option.label}
                  value={option.value}
                />
              ))}
            </Picker>
          </View>
      )}

      {error || helper ? (
        <Text
          style={[
            styles.helper,
            { color: error ? Colors.errorDark : Colors.textSecondary },
          ]}
        >
          {error || helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spaceProp.xs,
  },
  label: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: theme.typography.fieldLabel.fontWeight,
    letterSpacing: theme.typography.fieldLabel.letterSpacing,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spaceProp.sm,
    minHeight: rs(48),
    backgroundColor: Colors.surface,
    borderRadius: radiusProp.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: spaceProp.md,
    paddingVertical: spaceProp.sm,
  },
  fieldError: {
    borderColor: Colors.error,
  },
  value: {
    flex: 1,
    fontSize: theme.typography.input.fontSize,
    fontWeight: theme.typography.input.fontWeight,
    color: Colors.textPrimary,
  },
  helper: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: theme.typography.label.fontWeight,
    letterSpacing: theme.typography.label.letterSpacing,
  },
});
