import { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import PinPad from './PinPad';
import { ConfirmDialog } from './ui';
import { useSecurity } from '../context/SecurityContext';
import { verifyPin, authenticateBiometric, isBiometricEnabled, getBiometricLabel, clearPin } from '../utils/security';
import { resetDatabase } from '../utils/database';

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

const SecurityLock = () => {
  const { isLocked, pinLength, unlock, onSecurityDisabled } = useSecurity();
  const [error, setError] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [biometricOn, setBiometricOn] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Biometrics');
  const [verifying, setVerifying] = useState(false);
  const entrance = useRef(new Animated.Value(0)).current;
  const shakeRef = useRef(new Animated.Value(0)).current;
  const lockedRef = useRef(false);

  useEffect(() => {
    if (isLocked && !lockedRef.current) {
      lockedRef.current = true;
      setError(null);
      setAttempts(0);
      setLockoutSeconds(0);
      Animated.spring(entrance, {
        toValue: 1,
        tension: 60,
        friction: 10,
        useNativeDriver: true,
      }).start();
    } else if (!isLocked) {
      lockedRef.current = false;
    }
  }, [isLocked, entrance]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [biometric, label] = await Promise.all([isBiometricEnabled(), getBiometricLabel()]);
      if (!mounted) return;
      setBiometricOn(biometric);
      setBiometricLabel(label);
    })();
    return () => {
      mounted = false;
    };
  }, [isLocked]);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutSeconds((s) => {
        if (s <= 1) {
          clearInterval(interval);
          setAttempts(0);
          setError(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutSeconds]);

  const handleComplete = useCallback(
    async (entered) => {
      if (verifying) return;
      setVerifying(true);
      setError(null);
      const ok = await verifyPin(entered);
      if (ok) {
        setAttempts(0);
        lockedRef.current = false;
        setVerifying(false);
        unlock();
        return;
      }
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setError('Incorrect PIN. Please try again.');
      if (nextAttempts >= MAX_ATTEMPTS) {
        setError(`Too many attempts. Locked for ${LOCKOUT_SECONDS}s.`);
        setLockoutSeconds(LOCKOUT_SECONDS);
      }
      Animated.sequence([
        Animated.timing(shakeRef, { toValue: 10, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeRef, { toValue: -10, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeRef, { toValue: 6, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeRef, { toValue: -6, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeRef, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start(() => {
        // Re-enable only once the shake actually stops (completed or
        // interrupted) — never synchronously before the animation runs.
        setVerifying(false);
      });
    },
    [verifying, attempts, unlock]
  );

  const handleBiometric = useCallback(async () => {
    if (verifying) return;
    setVerifying(true);
    const ok = await authenticateBiometric();
    if (ok) {
      setError(null);
      lockedRef.current = false;
      unlock();
    }
    setVerifying(false);
  }, [verifying, unlock]);

  const handleForgot = useCallback(() => {
    (async () => {
      const confirmed = await ConfirmDialog.confirmDestructive({
        title: 'Forgot PIN?',
        message: 'For your security, the only way to recover access to TapBudget is to erase all data stored on this device. This action cannot be undone.',
        confirmLabel: 'Erase All Data',
      });
      if (!confirmed) return;
      try {
        await clearPin();
      } catch (error) {
        console.warn('SecurityLock: failed to clear PIN', error);
        ConfirmDialog.alert('Error', 'Could not disable the PIN. Please try again.');
        return;
      }
      await resetDatabase();
      lockedRef.current = false;
      onSecurityDisabled();
    })();
  }, [onSecurityDisabled]);

  if (!isLocked) return null;

  const lockedOut = lockoutSeconds > 0;

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: entrance,
            transform: [
              { scale: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
            ],
          },
        ]}
      >
        <Animated.View style={[styles.hero, { transform: [{ translateX: shakeRef }] }]}>
          <View style={styles.heroWrap}>
            <View style={styles.heroGlow} />
            <View style={styles.iconBadge}>
              <Ionicons name="shield-checkmark" size={40} color={Colors.primary} />
            </View>
          </View>
          <Text style={styles.appName}>TapBudget</Text>
          <Text style={styles.subtitle}>
            {lockedOut
              ? `Too many attempts. Try again in ${lockoutSeconds}s.`
              : 'Enter your PIN to unlock'}
          </Text>
        </Animated.View>

        <View style={styles.keypadWrap}>
          <PinPad
            pinLength={pinLength}
            onComplete={handleComplete}
            error={lockedOut ? null : error}
            disabled={lockedOut || verifying}
            biometricEnabled={biometricOn}
            biometricLabel={biometricLabel}
            onBiometricPress={handleBiometric}
            onForgotPress={lockedOut ? undefined : handleForgot}
          />
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xxl,
  },
  hero: {
    alignItems: 'center',
  },
  heroWrap: {
    width: rs(140),
    height: rs(140),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  heroGlow: {
    position: 'absolute',
    width: rs(140),
    height: rs(140),
    borderRadius: rs(70),
    backgroundColor: 'rgba(13,148,136,0.1)',
  },
  iconBadge: {
    width: rs(88),
    height: rs(88),
    borderRadius: theme.radius.xxl + rs(8),
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(13,148,136,0.12)',
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
      },
      android: { elevation: 5 },
    }),
  },
  keypadWrap: {
    marginTop: theme.spacing.xxxl,
    alignItems: 'center',
  },
  appName: {
    fontSize: theme.typography.heading.fontSize + 6,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: theme.spacing.xs + 2,
  },
  subtitle: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

export default SecurityLock;
