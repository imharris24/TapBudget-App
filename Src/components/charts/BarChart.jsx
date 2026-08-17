import { View, Text, StyleSheet } from 'react-native';

const BarChart = ({
  data = [],
  width,
  height = 150,
  barColor = '#0D9488',
  showValues = true,
  formatValue,
  formatLabel,
  valueColor,
  barRadius = 5,
}) => {
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const bottom = 20;
  const top = showValues ? 15 : 0;
  const plotHeight = Math.max(20, height - bottom - top);
  const count = data.length || 1;
  const gap = count > 14 ? 2 : 6;
  const barWidth = Math.max(4, Math.min(36, (width - gap * Math.max(0, count - 1)) / count) * 0.72);

  const renderBars = (includeLabelSpace) => {
    const container = includeLabelSpace
      ? styles.plotRow
      : [styles.plotRow, styles.labelRow];
    return (
      <View
        style={[
          container,
          includeLabelSpace ? { height: plotHeight, gap } : { gap: gap > 6 ? 6 : 2 },
        ]}
      >
        {data.map((d, i) => {
          const value = Number(d.value) || 0;
          const h = Math.max(2, (value / max) * plotHeight);
          return (
            <View key={i} style={{ width: barWidth, alignItems: 'center' }}>
              {includeLabelSpace && showValues && (
                <Text
                  numberOfLines={1}
                  style={[styles.valueLabel, { color: valueColor || d.valueColor || '#64748B' }]}
                >
                  {formatValue ? formatValue(value) : Math.round(value)}
                </Text>
              )}
              <View
                style={{
                  width: '100%',
                  height: h,
                  borderRadius: barRadius,
                  backgroundColor: d.color || barColor,
                }}
              />
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={{ width, height }}>
      {renderBars(true)}
      <View style={[styles.plotRow, styles.labelRow, { height: bottom, gap: gap > 6 ? 6 : 2 }]}>
        {data.map((d, i) => (
          <View key={i} style={{ width: barWidth, alignItems: 'center' }}>
            <Text numberOfLines={1} style={styles.xLabel}>
              {formatLabel ? formatLabel(d, i) : d.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  plotRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  labelRow: {
    alignItems: 'flex-start',
  },
  valueLabel: {
    fontSize: 9,
    marginBottom: 3,
    fontVariant: ['tabular-nums'],
  },
  xLabel: {
    fontSize: 9,
    color: '#94A3B8',
  },
});

export default BarChart;
