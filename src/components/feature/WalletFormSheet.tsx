import { useForm, type UseFormSetError } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ZodError } from 'zod';

import { Button, Input, SegmentedControl, Sheet } from '@/components/ui';
import type { Wallet } from '@/db/repositories/wallets';
import {
  COLOR_PRESETS,
  COMMON_CURRENCIES,
  WALLET_ICON_PRESETS,
  WALLET_TYPE_OPTIONS,
} from '@/features/wallets/meta';
import { createWalletSchema, updateWalletSchema, type WalletType } from '@/lib/schemas';
import { CURRENCIES, formatMoney, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface WalletFormSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    type: WalletType;
    currency: string;
    openingBalance: number;
    icon: string | null;
    color: string | null;
  }) => Promise<unknown> | void;
  wallet?: Wallet;
  submitLabel?: string;
}

interface WalletFormValues {
  name: string;
  type: WalletType;
  currency: string;
  openingBalance: string;
  color: string;
  icon: string;
}

function applyZodErrors(error: ZodError, setError: UseFormSetError<WalletFormValues>) {
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof WalletFormValues | undefined;
    if (field) {
      setError(field, { message: issue.message });
    }
  }
}

export function WalletFormSheet({
  visible,
  onClose,
  onSubmit,
  wallet,
  submitLabel = 'Save wallet',
}: WalletFormSheetProps) {
  const { colors } = useTheme();
  const isEdit = wallet !== undefined;

  const { handleSubmit, reset, setError, setValue, watch } = useForm<WalletFormValues>({
    defaultValues: {
      name: wallet?.name ?? '',
      type: wallet?.type ?? 'cash',
      currency: wallet?.currency ?? 'USD',
      openingBalance: wallet ? formatMoney(wallet.openingBalance, wallet.currency) : '',
      color: wallet?.color ?? COLOR_PRESETS[0],
      icon: wallet?.icon ?? 'Wallet',
    },
  });

  const type = watch('type');
  const currency = watch('currency');
  const color = watch('color');
  const icon = watch('icon');

  async function submit(values: WalletFormValues) {
    const minor = toMinor(values.openingBalance || '0', values.currency);
    const payload = {
      name: values.name,
      type: values.type,
      currency: values.currency,
      openingBalance: minor,
      icon: values.icon,
      color: values.color,
    };
    const result = isEdit
      ? updateWalletSchema.safeParse({ ...payload, id: wallet.id })
      : createWalletSchema.safeParse(payload);
    if (!result.success) {
      applyZodErrors(result.error, setError);
      return;
    }
    await onSubmit(payload);
    reset();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={isEdit ? 'Edit wallet' : 'New wallet'}>
      <Input
        label="Name"
        value={watch('name')}
        onChangeText={(value) => setValue('name', value, { shouldValidate: false })}
        placeholder="e.g. Cash"
        autoCapitalize="words"
      />

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Type</Text>
        <SegmentedControl
          options={WALLET_TYPE_OPTIONS}
          value={type}
          onChange={(value) => setValue('type', value)}
        />
      </View>

      <Input
        label="Opening balance"
        value={watch('openingBalance')}
        onChangeText={(value) => setValue('openingBalance', value, { shouldValidate: false })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency] ? CURRENCIES[currency].symbol : currency}
      />

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Currency</Text>
        <View style={styles.chipRow}>
          {COMMON_CURRENCIES.map((code) => {
            const selected = code === currency;
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setValue('currency', code)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.text }]}
                >
                  {code}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Icon</Text>
        <View style={styles.swatchRow}>
          {WALLET_ICON_PRESETS.map((name) => {
            const selected = name === icon;
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={name}
                accessibilityState={{ selected }}
                onPress={() => setValue('icon', name)}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: selected ? colors.primarySubtle : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <FeatureIcon name={name} color={selected ? colors.primary : colors.textMuted} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Color</Text>
        <View style={styles.swatchRow}>
          {COLOR_PRESETS.map((preset) => {
            const selected = preset === color;
            return (
              <Pressable
                key={preset}
                accessibilityRole="button"
                accessibilityLabel={preset}
                accessibilityState={{ selected }}
                onPress={() => setValue('color', preset)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: preset },
                  selected && styles.colorSwatchSelected,
                ]}
              />
            );
          })}
        </View>
      </View>

      <Button
        variant="primary"
        fullWidth
        onPress={() => {
          void handleSubmit(submit)();
        }}
      >
        {submitLabel}
      </Button>
      <Button variant="ghost" fullWidth onPress={onClose}>
        Cancel
      </Button>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  fieldLabel: {
    ...typeScale.label,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typeScale.caption,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
  colorSwatchSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});
