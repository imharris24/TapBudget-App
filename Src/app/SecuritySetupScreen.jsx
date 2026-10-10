import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { Button } from '../components/ui';

const BENEFITS = [
  { icon: 'finger-print-outline', text: 'Unlock with PIN or fingerprint / Face ID' },
  { icon: 'lock-closed-outline', text: 'Your data is protected the moment you leave the app' },
  { icon: 'shield-checkmark-outline', text: 'Everything stays private on your device' },
];

const SecuritySetupScreen = () => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.heroWrap}>
          <View style={styles.heroGlow} />
          <View style={styles.heroGlowOuter} />
          <View style={styles.iconBadge}>
            <Ionicons name="shield-checkmark" size={64} color={Colors.primary} />
          </View>
        </View>

        <Text style={styles.title}>Protect your budget</Text>
        <Text style={styles.subtitle}>
          TapBudget keeps your finances private. Add a quick lock so only you can see your money.
        </Text>

        <View style={styles.benefitsCard}>
          {BENEFITS.map((item) => (
            <View key={item.text} style={styles.benefitRow}>
              <View style={styles.benefitIcon}>
                <Ionicons name={item.icon} size={22} color={Colors.primary} />
              </View>
              <Text style={styles.benefitText}>{item.text}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label="Set Up PIN"
          variant="primary"
          fullWidth
          onPress={() => router.push({ pathname: '/PinSetupScreen', params: { returnTo: 'onboarding' } })}
        />
        <Button
          label="Skip for now"
          variant="ghost"
          fullWidth
          onPress={() => router.replace('/')}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xxxl,
  },
  heroWrap: {
    width: rs(168),
    height: rs(168),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xxl + 4,
  },
  heroGlowOuter: {
    position: 'absolute',
    width: rs(168),
    height: rs(168),
    borderRadius: rs(84),
    backgroundColor: 'rgba(13,148,136,0.06)',
  },
  heroGlow: {
    position: 'absolute',
    width: rs(132),
    height: rs(132),
    borderRadius: rs(66),
    backgroundColor: 'rgba(13,148,136,0.12)',
  },
  iconBadge: {
    width: rs(96),
    height: rs(96),
    borderRadius: rs(30),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.primary,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.12)',
  },
  title: {
    fontSize: theme.typography.hero.fontSize - 2,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: theme.spacing.md + 2,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: theme.typography.subheading.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xxl,
    marginBottom: theme.spacing.xxxl,
    maxWidth: 340,
  },
  benefitsCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xxl,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg + 2,
    gap: theme.spacing.lg + 2,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.04)',
    ...theme.shadow.md,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md + 2,
  },
  benefitIcon: {
    width: rs(44),
    height: rs(44),
    borderRadius: theme.radius.lg,
    backgroundColor: 'rgba(13,148,136,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    flex: 1,
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '500',
    color: Colors.textPrimary,
    lineHeight: theme.spacing.xl + 1,
  },
  footer: {
    paddingHorizontal: theme.spacing.xxxl,
    paddingBottom: theme.spacing.xxl,
    marginTop: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});

export default SecuritySetupScreen;