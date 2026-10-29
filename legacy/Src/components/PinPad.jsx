import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { Button } from './ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

const Key = ({ children, onPress, onLongPress, disabled }) => (
  <Pressable
    style={({ pressed }) => [
      styles.key,
      pressed && !disabled && styles.keyPressed,
      disabled && styles.keyDisabled,
    ]}
    onPress={onPress}
    onLongPress={onLongPress}
    disabled={disabled}
    android_ripple={{ color: 'rgba(15,23,42,0.08)', borderless: true }}
  >
    {children}
  </Pressable>
);

const PinPad = ({
  pinLength = 4,
  onComplete,
  error = null,
  disabled = false,
  biometricEnabled = false,
  biometricLabel = 'Biometrics',
  onBiometricPress,
  onForgotPress,
}) => {
  const [pin, setPin] = useState('');
  const pinRef = useRef('');
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const submitTimeout = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (submitTimeout.current) clearTimeout(submitTimeout.current);
    };
  }, []);

  const updatePin = (next) => {
    pinRef.current = next;
    setPin(next);
  };

  useEffect(() => {
    if (error) {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 12, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -12, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();
    }
  }, [error, shakeAnim]);

  const pressKey = (key) => {
    if (disabled) return;
    const next = pinRef.current + key;
    updatePin(next);
    if (next.length === pinLength) {
      if (submitTimeout.current) clearTimeout(submitTimeout.current);
      submitTimeout.current = setTimeout(() => {
        submitTimeout.current = null;
        // Never touch state or invoke callbacks after unmount.
        if (!mountedRef.current) return;
        updatePin('');
        onComplete && onComplete(next);
      }, 140);
    }
  };

  const pressDelete = () => {
    if (disabled) return;
    updatePin(pinRef.current.slice(0, -1));
  };

  const clearAll = () => {
    if (disabled) return;
    updatePin('');
  };

  const renderDots = () => {
    return Array.from({ length: pinLength }).map((_, i) => (
      <View
        key={i}
        style={[styles.dot, i < pin.length ? styles.dotFilled : styles.dotEmpty]}
      />
    ));
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
      >
        {renderDots()}
      </Animated.View>

      {error ? <Text style={styles.errorText}>{error}</Text> : <View style={styles.errorPlaceholder} />}

      <View style={styles.keypad}>
        {KEYS.map((key) => (
          <Key key={key} onPress={() => pressKey(key)} disabled={disabled}>
            <Text style={styles.keyText}>{key}</Text>
          </Key>
        ))}

        {biometricEnabled ? (
          <Key onPress={onBiometricPress} disabled={disabled}>
            <Ionicons name="finger-print" size={rs(30)} color={Colors.primary} />
          </Key>
        ) : (
          <View style={[styles.key, styles.keyBlank]} />
        )}

        <Key onPress={() => pressKey('0')} disabled={disabled}>
          <Text style={styles.keyText}>0</Text>
        </Key>

        <Key
          onPress={pin.length > 0 ? pressDelete : undefined}
          onLongPress={clearAll}
          disabled={disabled}
        >
          <Ionicons
            name="backspace-outline"
            size={rs(26)}
            color={pin.length > 0 ? Colors.textPrimary : '#CBD5E1'}
          />
        </Key>
      </View>

      {onForgotPress && (
        <Button
          label="Forgot PIN?"
          variant="ghost"
          size="sm"
          onPress={onForgotPress}
          style={{ marginTop: theme.spacing.xl }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: rs(26),
    marginBottom: theme.spacing.lg,
  },
  dot: {
    width: rs(14),
    height: rs(14),
    borderRadius: rs(7),
    marginHorizontal: theme.spacing.sm,
  },
  dotFilled: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 3,
  },
  dotEmpty: {
    backgroundColor: Colors.borderLight,
    borderWidth: 1.5,
    borderColor: Colors.textDisabled,
  },
  errorText: {
    color: Colors.error,
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    marginBottom: theme.spacing.lg - 2,
    minHeight: theme.spacing.xl,
    textAlign: 'center',
  },
  errorPlaceholder: {
    height: theme.spacing.xl,
    marginBottom: theme.spacing.lg - 2,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 340,
    gap: theme.spacing.sm,
  },
  key: {
    width: '30%',
    aspectRatio: 1.45,
    borderRadius: theme.radius.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  keyPressed: {
    backgroundColor: Colors.borderLight,
    borderColor: 'rgba(15,23,42,0.1)',
    transform: [{ scale: 0.96 }],
  },
  keyDisabled: {
    opacity: 0.6,
  },
  keyBlank: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  keyText: {
    fontSize: theme.typography.hero.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});

export default PinPad;