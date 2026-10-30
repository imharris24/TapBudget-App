import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { Card } from '@/components/ui';
import type { TrendPoint } from '@/features/insights';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export interface TrendChartProps {
  points: TrendPoint[];
  currency?: string;
}

export function TrendChart({ points, currency = 'USD' }: TrendChartProps) {
  const { colors } = useTheme();
  const width = 320;
  const height = 120;
  const padding = 16;
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;

  const max = Math.max(...points.map((point) => point.value), 1);
  const stepX = points.length > 1 ? innerWidth / (points.length - 1) : innerWidth;
  const coords = points.map((point, index) => ({
    x: padding + index * stepX,
    y: padding + innerHeight - (point.value / max) * innerHeight,
  }));
  const polylinePoints = coords.map((coord) => `${coord.x},${coord.y}`).join(' ');

  return (
    <Card padded style={styles.card}>
      <Text style={[styles.title, { color: colors.textMuted }]}>Spending trend</Text>
      {points.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textTertiary }]}>
          No expenses to chart in this period.
        </Text>
      ) : (
        <>
          <Svg width={width} height={height}>
            <Line
              x1={padding}
              y1={padding + innerHeight}
              x2={padding + innerWidth}
              y2={padding + innerHeight}
              stroke={colors.border}
              strokeWidth={1}
            />
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke={colors.primary}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {coords.map((coord, index) => (
              <Circle
                key={String(points[index]?.date)}
                cx={coord.x}
                cy={coord.y}
                r={3}
                fill={colors.primary}
              />
            ))}
          </Svg>
          <View style={styles.labels}>
            {points.map((point) => (
              <Text key={point.key} style={[styles.label, { color: colors.textTertiary }]}>
                {point.label}
              </Text>
            ))}
          </View>
          <View style={styles.legend}>
            <Text style={[styles.legendText, { color: colors.textMuted }]}>
              Peak {formatMoney(max, currency)}
            </Text>
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  title: {
    ...typeScale.label,
  },
  empty: {
    ...typeScale.body,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -spacing.sm,
  },
  label: {
    ...typeScale.caption,
  },
  legend: {
    alignItems: 'flex-end',
  },
  legendText: {
    ...typeScale.caption,
  },
});
