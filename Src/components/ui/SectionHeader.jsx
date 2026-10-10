import { View, Text, StyleSheet } from 'react-native';
import AppIcon from './AppIcon';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';

/**
 * Section card header (`DESIGN.md` §5.6): `[36×36 icon chip] [title + subtitle]`.
 * Brand layer (React Native), `lg` bottom margin.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.subtitle]
 * @param {string} [props.icon] Logical icon name (rendered in a teal `1A` chip).
 * @param {import('react').ReactNode} [props.right] Trailing content (e.g. a value or action).
 */
export default function SectionHeader({ title, subtitle, icon, right }) {
  return (
    <View style={styles.row}>
      {icon ? (
        <View style={styles.chip}>
          <AppIcon name={icon} size={18} color={Colors.primary} />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  chip: {
    width: rs(36),
    height: rs(36),
    borderRadius: theme.radius.md,
    backgroundColor: `${Colors.primary}1A`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: theme.typography.label.fontWeight,
    letterSpacing: theme.typography.label.letterSpacing,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
});
