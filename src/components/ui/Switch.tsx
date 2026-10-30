import { Switch as RNSwitch, type SwitchProps } from 'react-native';

import { useTheme } from '@/theme';

export interface AppSwitchProps extends Omit<SwitchProps, 'trackColor' | 'thumbColor'> {
  label?: string;
}

export function Switch({ label, value, disabled, ...rest }: AppSwitchProps) {
  const { colors } = useTheme();

  return (
    <RNSwitch
      accessibilityLabel={label}
      value={value}
      disabled={disabled}
      trackColor={{ false: colors.surfaceMuted, true: colors.primarySubtle }}
      thumbColor={value ? colors.primary : colors.textTertiary}
      ios_backgroundColor={colors.surfaceMuted}
      {...rest}
    />
  );
}
