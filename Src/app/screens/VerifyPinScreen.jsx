import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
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
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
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
    paddingHorizontal: 16,
  },
  header: {
    alignItems: 'center',
  },
  iconBadge: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
  },
  keypadWrap: {
    marginTop: 36,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
});

export default VerifyPinScreen;