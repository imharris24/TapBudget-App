import { View, StyleSheet, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import Svg, { Circle, G } from 'react-native-svg';
import Colors from '../../constants/colors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const GAP_SIZE = 2;

const DonutChart = ({ data = [], size = 160, strokeWidth = 24, trackColor = Colors.borderLight, children }) => {
  const total = data.reduce((s, d) => s + (Number(d.value) || 0), 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const animatedProgress = useRef(new Animated.Value(0)).current;

  // Replay the entrance animation whenever segment values/colors change, not
  // only when the number of segments changes (e.g. budget progress update).
  const valueSignature = data.map((d) => `${d.color}:${Number(d.value) || 0}`).join('|');

  useEffect(() => {
    animatedProgress.setValue(0);
    Animated.timing(animatedProgress, {
      toValue: 1,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [valueSignature]);

  const gapCount = Math.max(0, data.length - 1);
  const availableCircumference = circumference - (gapCount * GAP_SIZE);

  let offset = 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {data.map((d, i) => {
            const fraction = (Number(d.value) || 0) / total;
            const dash = fraction * availableCircumference;
            const segment = (
              <AnimatedCircle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={d.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${Math.max(0, availableCircumference - dash)}`}
                strokeDashoffset={-offset}
                fill="none"
                strokeLinecap="round"
                opacity={animatedProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 1],
                })}
              />
            );
            offset += dash + GAP_SIZE;
            return segment;
          })}
        </G>
      </Svg>
      {children && (
        <View style={styles.center}>
          {children}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default DonutChart;
