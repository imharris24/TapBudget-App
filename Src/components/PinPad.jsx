import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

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

  const updatePin = (next) => {
    pinRef.current = next;
    setPin(next);
  };

  useEffect(() => {
    if (error) {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 12, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -12, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    }
  }, [error, shakeAnim]);

  const pressKey = (key) => {
    if (disabled) return;
    const next = pinRef.current + key;
    updatePin(next);
    if (next.length === pinLength) {
      setTimeout(() => {
        updatePin('');
        onComplete && onComplete(next);
      }, 120);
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
        style={[
          styles.dot,
          i < pin.length ? styles.dotFilled : styles.dotEmpty,
        ]}
      />
    ));
  };

  const bottomLeft = () => {
    if (biometricEnabled) {
      return (
        <TouchableOpacity
          style={styles.key}
          onPress={onBiometricPress}
          activeOpacity={0.7}
        >
          <Ionicons name="finger-print" size={30} color={Colors.primary} />
        </TouchableOpacity>
      );
    }
    return <View style={styles.key} />;
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
      >
        {renderDots()}
      </Animated.View>

      {error ? <Text style={styles.errorText}>{error}</Text> : <Text style={styles.errorText} />}

      <View style={styles.keypad}>
        {KEYS.map((key) => (
          <TouchableOpacity
            key={key}
            style={styles.key}
            onPress={() => pressKey(key)}
            activeOpacity={0.6}
            disabled={disabled}
          >
            <Text style={styles.keyText}>{key}</Text>
          </TouchableOpacity>
        ))}

        {bottomLeft()}

        <TouchableOpacity
          style={styles.key}
          onPress={() => pressKey('0')}
          activeOpacity={0.6}
          disabled={disabled}
        >
          <Text style={styles.keyText}>0</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.key}
          onPress={pin.length > 0 ? pressDelete : undefined}
          onLongPress={clearAll}
          activeOpacity={0.6}
          disabled={disabled}
        >
          {pin.length > 0 ? (
            <Ionicons name="backspace-outline" size={26} color={Colors.textPrimary} />
          ) : (
            <Ionicons name="backspace-outline" size={26} color={Colors.textSecondary} style={styles.invisibleIcon} />
          )}
        </TouchableOpacity>
      </View>

      {onForgotPress && (
        <TouchableOpacity style={styles.forgotButton} onPress={onForgotPress} activeOpacity={0.7}>
          <Text style={styles.forgotText}>Forgot PIN?</Text>
        </TouchableOpacity>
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
    height: 24,
    marginBottom: 6,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginHorizontal: 8,
  },
  dotFilled: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  dotEmpty: {
    backgroundColor: '#E2E8F0',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  errorText: {
    color: Colors.error,
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 12,
    minHeight: 20,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 340,
  },
  key: {
    width: 96,
    height: 68,
    marginHorizontal: 8,
    marginVertical: 6,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  keyText: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  invisibleIcon: {
    opacity: 0,
  },
  forgotButton: {
    marginTop: 18,
    padding: 10,
  },
  forgotText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
});

export default PinPad;
