import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import Button from './ui/Button';

/**
 * Shared error surface for failed data loads (DESIGN.md §5.10).
 * BRAND (RN) layer — screens render this instead of leaving a rejected
 * promise unhandled.
 */
const LoadErrorState = ({ message = 'Something went wrong.', onRetry }) => (
  <View style={styles.container}>
    <View style={styles.iconWrap}>
      <Ionicons name="alert-circle-outline" size={rs(40)} color={Colors.error} />
    </View>
    <Text style={styles.title}>Couldn't load</Text>
    <Text style={styles.message}>{message}</Text>
    {onRetry ? (
      <Button label="Try Again" variant="secondary" onPress={onRetry} style={styles.retryButton} />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xxxl,
    paddingVertical: theme.spacing.xxl,
  },
  iconWrap: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(40),
    backgroundColor: 'rgba(220,38,38,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  message: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  retryButton: {
    marginTop: theme.spacing.xs,
  },
});

export default LoadErrorState;
