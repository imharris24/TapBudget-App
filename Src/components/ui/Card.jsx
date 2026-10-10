import { View, StyleSheet } from 'react-native';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { hairline } from './tokens';

/**
 * Brand-layer card (`DESIGN.md` §5.6) — React Native, not native.
 * `surface` fill · `radius.xl` · hairline border · `shadow.sm` (sections use
 * `shadow.md`) · padding `xl`.
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children
 * @param {boolean} [props.padded=true]
 * @param {'sm'|'md'|'lg'} [props.elevation='sm'] Section cards use `md`.
 * @param {import('react-native').StyleProp<import('react-native').ViewStyle>} [props.style]
 */
export default function Card({ children, padded = true, elevation = 'sm', style }) {
  return (
    <View style={[styles.base, theme.shadow[elevation], padded && styles.padded, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: hairline,
  },
  padded: {
    padding: theme.spacing.xl,
  },
});
