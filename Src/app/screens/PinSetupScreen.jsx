import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import PinPad from '../../components/PinPad';
import PageHeader from '../../components/PageHeader';
import { useSecurity } from '../../context/SecurityContext';
import { setPin, DEFAULT_PIN_LENGTH, MAX_PIN_LENGTH } from '../../utils/security';

const LENGTH_OPTIONS = [DEFAULT_PIN_LENGTH, 6];

const PinSetupScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const returnTo = params.returnTo === 'onboarding' ? 'home' : 'settings';

  const { onPinCreated } = useSecurity();

  const [step, setStep] = useState('create');
  const [length, setLength] = useState(DEFAULT_PIN_LENGTH);
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setError(null);
  }, [step, length]);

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
    if (step === 'create') {
      setFirstPin(entered);
      transition('confirm');
      return;
    }
    if (entered !== firstPin) {
      setError('PINs do not match. Please try again.');
      setFirstPin('');
      setTimeout(() => transition('create'), 900);
      return;
    }
    setSaving(true);
    try {
      await setPin(entered);
      await onPinCreated();
      if (returnTo === 'home') {
        router.replace('/');
      } else {
        router.back();
      }
    } catch (_) {
      setError('Something went wrong. Please try again.');
      setSaving(false);
    }
  };

  const isConfirm = step === 'confirm';

  const handleLengthChange = (value) => {
    setLength(value);
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <PageHeader
        title={returnTo === 'home' ? 'Protect Your Budget' : 'Set Up PIN'}
        showBackArrow={returnTo !== 'home'}
        onBackPress={() => router.back()}
      />

      <View style={styles.content}>
        <Animated.View style={[styles.body, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons
                name={isConfirm ? 'shield-checkmark' : 'shield-outline'}
                size={36}
                color={Colors.primary}
              />
            </View>

            <Text style={styles.title}>{isConfirm ? 'Confirm your PIN' : 'Choose a PIN'}</Text>
            <Text style={styles.subtitle}>
              {isConfirm
                ? 'Enter the same PIN again to confirm it.'
                : 'Your PIN is used to unlock TapBudget. Keep it private.'}
            </Text>

            {!isConfirm && (
              <View style={styles.lengthSelector}>
                {LENGTH_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.lengthOption, length === option && styles.lengthOptionActive]}
                    onPress={() => handleLengthChange(option)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.lengthOptionText,
                        length === option && styles.lengthOptionTextActive,
                      ]}
                    >
                      {option} digits
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {!isConfirm && (
              <Text style={styles.lengthHint}>
                You&apos;ll enter {length} digits each time you unlock.
              </Text>
            )}
          </View>

          <View style={styles.keypadWrap}>
            <PinPad
              key={`${step}-${length}`}
              pinLength={length}
              onComplete={handleComplete}
              error={error}
              disabled={saving}
            />
          </View>
        </Animated.View>

        <View style={styles.stepIndicator}>
          <View style={[styles.stepDot, !isConfirm && styles.stepDotActive]} />
          <View style={[styles.stepDot, isConfirm && styles.stepDotActive]} />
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
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xl + 1,
    marginBottom: theme.spacing.xl,
    maxWidth: 320,
  },
  keypadWrap: {
    marginTop: theme.spacing.xxxl + 4,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xs,
  },
  lengthSelector: {
    flexDirection: 'row',
    backgroundColor: Colors.border,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xs,
    marginBottom: theme.spacing.sm + 2,
  },
  lengthOption: {
    paddingHorizontal: theme.spacing.xxl + 4,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: rs(11),
  },
  lengthOptionActive: {
    backgroundColor: '#FFFFFF',
    ...theme.shadow.sm,
  },
  lengthOptionText: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  lengthOptionTextActive: {
    color: Colors.primary,
  },
  lengthHint: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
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

export default PinSetupScreen;