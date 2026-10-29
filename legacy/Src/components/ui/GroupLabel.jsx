import { View, StyleSheet } from 'react-native';
import { Text } from '@expo/ui';
import Colors from '../../constants/colors';
import { typeProp, withColor, spaceProp } from './tokens';

/**
 * Native group label for a stack of native rows (`fieldLabel`, uppercase).
 * Keeps a section of `ValueRow`/`SwitchRow`/`CheckboxRow` fully native (H1) —
 * never use an RN `Text` for this inside a native section.
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children
 * @param {import('react-native').StyleProp<import('react-native').ViewStyle>} [props.style]
 */
export default function GroupLabel({ children, style }) {
  return (
    <View style={[styles.wrap, style]}>
      <Text textStyle={withColor(typeProp.fieldLabel, Colors.textSecondary)}>
        {String(children).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spaceProp.md,
    paddingTop: spaceProp.sm,
    paddingBottom: spaceProp.xxs,
  },
});
