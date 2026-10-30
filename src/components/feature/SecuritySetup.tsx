import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card, Button } from '@/components/ui';
import { useTheme, typeScale, spacing } from '@/theme';
import { PinPad } from './PinPad';
import { pinService, PIN_MIN_LENGTH } from '@/services/security/pin';

export interface SecuritySetupProps {
  onComplete: () => void;
  title?: string;
}

export function SecuritySetup({ onComplete, title = 'Set a PIN' }: SecuritySetupProps) {
  const { colors } = useTheme();
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleChange(value: string) {
    setError(null);
    if (step === 'enter') {
      setPin(value);
      if (value.length >= PIN_MIN_LENGTH) {
        setStep('confirm');
      }
      return;
    }
    setConfirmPin(value);
    if (value.length >= PIN_MIN_LENGTH) {
      if (value !== pin) {
        setError('PINs do not match. Try again.');
        setStep('enter');
        setPin('');
        setConfirmPin('');
        return;
      }
      setBusy(true);
      try {
        await pinService.setupPin(value);
        onComplete();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to set PIN');
        setStep('enter');
        setPin('');
        setConfirmPin('');
      } finally {
        setBusy(false);
      }
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Card style={styles.card}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {step === 'enter' ? 'Choose a 4-6 digit PIN' : 'Re-enter your PIN to confirm'}
        </Text>
        {error ? (
          <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
        ) : null}
        <PinPad
          value={step === 'enter' ? pin : confirmPin}
          onChange={handleChange}
          disabled={busy}
        />
        <Button variant="ghost" fullWidth onPress={onComplete}>
          Skip for now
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
  title: {
    ...typeScale.title1,
  },
  subtitle: {
    ...typeScale.caption,
    textAlign: 'center',
  },
  error: {
    ...typeScale.caption,
    color: undefined,
    textAlign: 'center',
  },
});
