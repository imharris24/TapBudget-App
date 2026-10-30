import { useForm } from 'react-hook-form';

import { Button, Input, Sheet } from '@/components/ui';
import { CURRENCIES, toMinor } from '@/lib/money';

export interface GoalContributeSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (amount: number) => Promise<unknown> | void;
  mode: 'contribute' | 'withdraw';
  currency?: string;
}

interface GoalContributeValues {
  amount: string;
}

export function GoalContributeSheet({
  visible,
  onClose,
  onSubmit,
  mode,
  currency = 'USD',
}: GoalContributeSheetProps) {
  const { handleSubmit, reset, setValue, watch } = useForm<GoalContributeValues>({
    defaultValues: { amount: '' },
  });

  async function submit(values: GoalContributeValues) {
    const amount = toMinor(values.amount || '0', currency);
    if (amount <= 0) {
      return;
    }
    await onSubmit(amount);
    reset();
    onClose();
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={mode === 'contribute' ? 'Add to goal' : 'Withdraw from goal'}
    >
      <Input
        label="Amount"
        value={watch('amount')}
        onChangeText={(value) => setValue('amount', value, { shouldValidate: false })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency]?.symbol ?? currency}
      />
      <Button
        variant="primary"
        fullWidth
        onPress={() => {
          void handleSubmit(submit)();
        }}
      >
        {mode === 'contribute' ? 'Contribute' : 'Withdraw'}
      </Button>
      <Button variant="ghost" fullWidth onPress={onClose}>
        Cancel
      </Button>
    </Sheet>
  );
}
