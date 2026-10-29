import { View, Text, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import { rf } from '../../constants/responsive';
import Colors from '../../constants/colors';

const BarChart = ({
  data = [],
  width,
  height = 150,
  barColor = Colors.primary,
  showValues = true,
  formatValue,
  formatLabel,
  valueColor,
  barRadius = 5,
}) => {
  const animatedValuesRef = useRef([]);
  const fallbackAnimatedValue = useRef(new Animated.Value(1)).current;

  // Reconcile the animated value pool with the current data length so indices
  // never go missing (crash on .interpolate()) and stale values are released.
  if (animatedValuesRef.current.length !== data.length) {
    while (animatedValuesRef.current.length > data.length) {
      animatedValuesRef.current.pop().stopAnimation();
    }
    while (animatedValuesRef.current.length < data.length) {
      animatedValuesRef.current.push(new Animated.Value(0));
    }
  }
  const animatedValues = animatedValuesRef.current;

  useEffect(() => {
    animatedValues.forEach((val, i) => {
      Animated.timing(val, {
        toValue: 1,
        duration: 400,
        delay: i * 30,
        useNativeDriver: false,
      }).start();
    });
  }, [data.length]);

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
          const fullHeight = Math.max(2, (value / max) * plotHeight);
          return (
            <View key={i} style={{ width: barWidth, alignItems: 'center' }}>
              {includeLabelSpace && showValues && (
                <Text
                  numberOfLines={1}
                  style={[styles.valueLabel, { color: valueColor || d.valueColor || Colors.textMuted }]}
                >
                  {formatValue ? formatValue(value) : Math.round(value)}
                </Text>
              )}
              <Animated.View
                style={{
                  width: '100%',
                  height: (animatedValues[i] || fallbackAnimatedValue).interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, fullHeight],
                  }),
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
    fontSize: rf(9),
    marginBottom: 3,
    fontVariant: ['tabular-nums'],
  },
  xLabel: {
    fontSize: rf(9),
    color: Colors.textMuted,
  },
});

export default BarChart;
