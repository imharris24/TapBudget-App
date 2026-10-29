import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Column, Row, Text, TextInput, useNativeState } from '@expo/ui';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { typeProp, withColor, spaceProp, radiusProp } from './tokens';

const growModifier =
  Platform.OS === 'ios'
    ? require('@expo/ui/swift-ui/modifiers').frame({ maxWidth: 10000 })
    : require('@expo/ui/jetpack-compose/modifiers').weight(1);

/**
 * Native text field (`@expo/ui` `TextInput`) with label / helper / error.
 *
 * @param {object} props
 * @param {string} props.label Field label (rendered uppercase, `fieldLabel`).
 * @param {string} [props.value]
 * @param {(text: string) => void} [props.onChangeText]
 * @param {string} [props.helper] Helper text below the field — always paired with the field.
 * @param {string} [props.error] Error message; shows `error` border **and** text (never colour alone).
 * @param {'text'|'numeric'|'decimal'|'email'|'phone-pad'|'url'} [props.keyboardType]
 * @param {boolean} [props.secureTextEntry]
 * @param {boolean} [props.multiline]
 * @param {string} [props.placeholder]
 * @param {string} [props.prefix] Money variant: currency symbol before the value.
 * @param {'left'|'center'|'right'} [props.textAlignment] Money variant defaults to `right`.
 * @param {boolean} [props.autoFocus]
 * @param {boolean} [props.editable]
 * @param {number} [props.maxLength]
 */
export default function TextField({
  label,
  value,
  onChangeText,
  helper,
  error,
  keyboardType = 'default',
  secureTextEntry = false,
  multiline = false,
  placeholder,
  prefix,
  textAlignment,
  autoFocus = false,
  editable = true,
  maxLength,
  testID,
  onSubmitEditing,
}) {
  const nativeText = useNativeState(value ?? '');

  // Push external value changes (form reset / initial load) into the native field.
  useEffect(() => {
    const now = nativeText.get ? nativeText.get() : nativeText.value;
    if ((now ?? '') !== (value ?? '')) {
      if (nativeText.set) nativeText.set(value ?? '');
      else nativeText.value = value ?? '';
    }
  }, [value, nativeText]);

  const borderColor = error
    ? Colors.error
    : Colors.border;

  const inputStyle = {
    backgroundColor: Colors.surface,
    borderRadius: radiusProp.md,
    borderWidth: 1.5,
    borderColor,
    paddingHorizontal: spaceProp.md,
    paddingVertical: spaceProp.md,
    ...(multiline ? { minHeight: theme.spacing.xxxl * 3 } : null),
  };

  const inputTextStyle = withColor(
    { ...typeProp.input, ...(textAlignment ? { textAlign: textAlignment } : null) },
    Colors.textPrimary
  );

  const field = (
    <TextInput
      value={nativeText}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textMuted}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      multiline={multiline}
      autoFocus={autoFocus}
      editable={editable}
      maxLength={maxLength}
      cursorColor={Colors.primary}
      selectionColor={`${Colors.primary}33`}
      style={inputStyle}
      textStyle={inputTextStyle}
      modifiers={prefix ? [growModifier] : undefined}
      testID={testID}
      onSubmitEditing={onSubmitEditing}
    />
  );

  const labelColor = error ? Colors.errorDark : Colors.textSecondary;

  return (
    <Column spacing={spaceProp.xs}>
      {label ? (
        <Text textStyle={withColor(typeProp.fieldLabel, labelColor)}>
          {label.toUpperCase()}
        </Text>
      ) : null}

      {prefix ? (
        <Row alignment="center" spacing={spaceProp.sm}>
          <Text textStyle={withColor(typeProp.input, Colors.textSecondary)}>{prefix}</Text>
          {field}
        </Row>
      ) : (
        field
      )}

      {error || helper ? (
        <Text textStyle={withColor(typeProp.label, error ? Colors.errorDark : Colors.textSecondary)}>
          {error || helper}
        </Text>
      ) : null}
    </Column>
  );
}
