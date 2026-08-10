import { View, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

const DonutChart = ({ data = [], size = 160, strokeWidth = 24, trackColor = '#EEF2F7', children }) => {
  const total = data.reduce((s, d) => s + (Number(d.value) || 0), 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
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
            const dash = fraction * circumference;
            const segment = (
              <Circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={d.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                fill="none"
              />
            );
            offset += dash;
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
