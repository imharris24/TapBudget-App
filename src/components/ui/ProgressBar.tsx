import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

export interface ProgressBarProps {
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
}

function clamp(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 100) {
    return 100;
  }
  return value;
}

export function ProgressBar({ progress, color, trackColor, height = 8 }: ProgressBarProps) {
  const { colors } = useTheme();
  const pct = clamp(progress);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: trackColor ?? colors.surfaceMuted },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${pct}%`,
            height,
            borderRadius: height / 2,
            backgroundColor: color ?? colors.primary,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    backgroundColor: 'transparent',
  },
});
