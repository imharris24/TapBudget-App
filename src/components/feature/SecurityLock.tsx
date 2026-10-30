import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Fingerprint } from 'lucide-react-native';

import { Card, Button } from '@/components/ui';
import { useTheme, typeScale, spacing, iconSize } from '@/theme';
import { PinPad } from './PinPad';
import { authenticateBiometric, canUseBiometric } from '@/services/security/biometrics';
import { pinService, PIN_MIN_LENGTH } from '@/services/security/pin';

export interface SecurityLockProps {
  onUnlocked: () => void;
  title?: string;
  subtitle?: string;
}

function formatRetry(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  if (min > 0) {
    return `${min}m ${sec}s`;
  }
  return `${sec}s`;
}

export function SecurityLock({ onUnlocked, title = 'Enter PIN', subtitle }: SecurityLockProps) {
  const { colors } = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);
  const [canBio, setCanBio] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    canUseBiometric()
      .then((ok) => {
        if (mounted) {
          setCanBio(ok);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!retryAfter) {
      return;
    }
    const timer = setInterval(() => {
      const remaining = retryAfter - Date.now();
      if (remaining <= 0) {
        setRetryAfter(null);
        setError(null);
      } else {
        setRetryAfter(remaining);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [retryAfter]);

  async function submitPin(value: string) {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await pinService.verifyPin(value);
      if (result.success) {
        onUnlocked();
        return;
      }
      setPin('');
      if (result.reason === 'locked') {
        setRetryAfter(result.retryAfter ?? null);
        setError('Too many attempts. Try again later.');
      } else if (result.reason === 'invalid') {
        if (result.retryAfter) {
          setRetryAfter(result.retryAfter);
          setError('Too many attempts. Try again later.');
        } else {
          setError('Incorrect PIN. Try again.');
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleBiometric() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const ok = await authenticateBiometric();
      if (ok) {
        onUnlocked();
      }
    } finally {
      setBusy(false);
    }
  }

  const locked = retryAfter !== null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {subtitle ?? 'Enter your PIN to unlock the app'}
          </Text>
        </View>

        {canBio ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Unlock with biometrics"
            onPress={handleBiometric}
            style={({ pressed }) => [
              styles.biometric,
              {
                backgroundColor: pressed ? colors.surfaceMuted : colors.primarySubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Fingerprint size={iconSize.lg} color={colors.primary} />
            <Text style={[styles.biometricText, { color: colors.primary }]}>Use biometrics</Text>
          </Pressable>
        ) : null}

        {error ? (
          <Text style={[styles.error, { color: colors.danger }]}>
            {locked && retryAfter ? `${error} (${formatRetry(retryAfter)})` : error}
          </Text>
        ) : null}

        <PinPad value={pin} onChange={(v) => setPin(v)} disabled={locked || busy} />
        <Button
          variant="primary"
          fullWidth
          disabled={pin.length < PIN_MIN_LENGTH || locked || busy}
          onPress={() => submitPin(pin)}
        >
          Unlock
        </Button>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    ...typeScale.title1,
  },
  subtitle: {
    ...typeScale.caption,
    textAlign: 'center',
  },
  biometric: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
  },
  biometricText: {
    ...typeScale.bodyStrong,
  },
  error: {
    ...typeScale.caption,
    textAlign: 'center',
  },
});
