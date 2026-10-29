import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import PinPad from '../../components/PinPad';
import PageHeader from '../../components/PageHeader';
import { useSecurity } from '../../context/SecurityContext';
import { verifyPin, clearPin, disableBiometric, getBiometricLabel } from '../../utils/security';

const VerifyPinScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isDisablePin = params.action === 'disablePin';

  const { pinLength, onSecuritySettingsChanged, onSecurityDisabled } = useSecurity();

  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('biometrics');

  useEffect(() => {
    let mounted = true;
    (async () => {
      const label = await getBiometricLabel();
      if (mounted) setBiometricLabel(label);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleComplete = useCallback(
    async (entered) => {
      if (processing) return;
      setProcessing(true);
      setError(null);
      const ok = await verifyPin(entered);
      if (!ok) {
        setError('Incorrect PIN. Please try again.');
        setProcessing(false);
        return;
      }
      try {
        if (isDisablePin) {
          await clearPin();
          await onSecurityDisabled();
        } else {
          await disableBiometric();
          await onSecuritySettingsChanged();
        }
      } catch (_) {
        setError('Something went wrong. Please try again.');
        setProcessing(false);
        return;
      }
      router.back();
    },
    [processing, isDisablePin, onSecurityDisabled, onSecuritySettingsChanged, router]
  );

  const title = isDisablePin ? 'Disable PIN' : 'Turn Off Biometric Login';
  const subtitle = isDisablePin
    ? 'Enter your current PIN to turn off the app lock.'
    : `Enter your current PIN to turn off ${biometricLabel.toLowerCase()} login.`;

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <PageHeader
        title={isDisablePin ? 'Disable PIN' : 'Biometric Login'}
        showBackArrow
        onBackPress={() => router.back()}
      />

      <View style={styles.content}>
        <View style={styles.body}>
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons
                name={isDisablePin ? 'lock-open-outline' : 'finger-print-outline'}
                size={36}
                color={Colors.primary}
              />
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>

          <View style={styles.keypadWrap}>
            <PinPad
              pinLength={pinLength}
              onComplete={handleComplete}
              error={error}
              disabled={processing}
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  header: {
    alignItems: 'center',
  },
  iconBadge: {
    width: rs(76),
    height: rs(76),
    borderRadius: rs(24),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg + 2,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.12)',
    ...theme.shadow.primary,
  },
  title: {
    fontSize: theme.typography.title.fontSize - 4,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xl + 1,
    maxWidth: 320,
  },
  keypadWrap: {
    marginTop: theme.spacing.xxxl + 4,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xs,
  },
});

export default VerifyPinScreen;