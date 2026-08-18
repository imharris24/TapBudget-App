import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import PinPad from '../../components/PinPad';
import PageHeader from '../../components/PageHeader';
import { useSecurity } from '../../context/SecurityContext';
import { verifyPin, changePin } from '../../utils/security';

const ChangePinScreen = () => {
  const router = useRouter();
  const { pinLength, onSecuritySettingsChanged } = useSecurity();

  const [step, setStep] = useState('verify');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setError(null);
  }, [step]);

  const transition = (nextStep) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setStep(nextStep);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleComplete = async (entered) => {
    if (saving) return;

    if (step === 'verify') {
      const ok = await verifyPin(entered);
      if (!ok) {
        setError('Incorrect PIN. Please try again.');
        return;
      }
      setCurrentPin(entered);
      setNewPin('');
      transition('create');
      return;
    }

    if (step === 'create') {
      if (entered === currentPin) {
        setError('New PIN must be different from your current PIN.');
        return;
      }
      setNewPin(entered);
      transition('confirm');
      return;
    }

    if (entered !== newPin) {
      setError('PINs do not match. Please try again.');
      setNewPin('');
      setTimeout(() => transition('create'), 900);
      return;
    }

    setSaving(true);
    try {
      await changePin(entered);
      await onSecuritySettingsChanged();
      router.back();
    } catch (_) {
      setError('Something went wrong. Please try again.');
      setSaving(false);
    }
  };

  const isVerify = step === 'verify';
  const isConfirm = step === 'confirm';

  const getTitle = () => {
    if (isVerify) return 'Enter current PIN';
    if (isConfirm) return 'Confirm new PIN';
    return 'Choose a new PIN';
  };

  const getSubtitle = () => {
    if (isVerify) return 'Verify your identity before changing the PIN.';
    if (isConfirm) return 'Enter the new PIN again to confirm it.';
    return `Choose ${pinLength} digits different from your current PIN.`;
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <PageHeader title="Change PIN" showBackArrow onBackPress={() => router.back()} />

      <View style={styles.content}>
        <Animated.View style={[styles.body, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons
                name={isVerify ? 'lock-closed' : 'key'}
                size={36}
                color={Colors.primary}
              />
            </View>

            <Text style={styles.title}>{getTitle()}</Text>
            <Text style={styles.subtitle}>{getSubtitle()}</Text>
          </View>

          <View style={styles.keypadWrap}>
            <PinPad
              key={`${step}-${pinLength}`}
              pinLength={pinLength}
              onComplete={handleComplete}
              error={error}
              disabled={saving}
            />
          </View>
        </Animated.View>

        <View style={styles.stepIndicator}>
          {['verify', 'create', 'confirm'].map((s) => (
            <View
              key={s}
              style={[
                styles.stepDot,
                step === s && styles.stepDotActive,
              ]}
            />
          ))}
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
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: theme.spacing.xxl + 4,
    gap: theme.spacing.sm,
  },
  stepDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#CBD5E1',
  },
  stepDotActive: {
    width: rs(24),
    backgroundColor: Colors.primary,
  },
});

export default ChangePinScreen;