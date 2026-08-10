import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path, Line, Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { niceMax, shortNumber } from '../../utils/statsEngine';

const LineChart = ({
  lines = [],
  width,
  height = 180,
  yLabelFormatter = (v) => shortNumber(v),
  xLabelCount = 3,
  showArea = true,
}) => {
  const padX = 6;
  const labelWidth = 42;
  const padTop = 12;
  const padBottom = 22;
  const plotW = Math.max(50, width - labelWidth - padX);
  const plotH = Math.max(30, height - padTop - padBottom);

  const allValues = lines.flatMap((l) => l.data.map((d) => Number(d.value) || 0));
  const maxVal = Math.max(...allValues, 1);
  const max = niceMax(maxVal);

  const yTicks = Array.from({ length: 4 }, (_, i) => (max / 3) * i);

  const points = lines.map((l) =>
    l.data.map((d, i) => ({
      x: labelWidth + padX + (plotW * i) / Math.max(1, l.data.length - 1),
      y: padTop + plotH - ((Number(d.value) || 0) / max) * plotH,
      label: d.label,
    }))
  );

  const linePath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

  const areaPath = (pts) => {
    if (!pts.length) return '';
    const first = pts[0];
    const last = pts[pts.length - 1];
    return `${linePath(pts)} L${last.x.toFixed(2)},${padTop + plotH} L${first.x.toFixed(2)},${padTop + plotH} Z`;
  };

  const firstLine = points[0] || [];
  const xTicks = [];
  const step = Math.max(1, Math.floor(firstLine.length / xLabelCount));
  for (let i = 0; i < firstLine.length; i += step) xTicks.push(firstLine[i]);
  if (firstLine.length && xTicks[xTicks.length - 1] !== firstLine[firstLine.length - 1]) {
    xTicks.push(firstLine[firstLine.length - 1]);
  }

  return (
    <View style={{ width }}>
      <Svg width={width} height={height}>
        {yTicks.map((tick, i) => {
          const y = padTop + plotH - (tick / max) * plotH;
          return (
            <SvgText
              key={`ytick-${i}`}
              x={labelWidth - 4}
              y={y + 3}
              fontSize={9}
              fill="#94A3B8"
              textAnchor="end"
            >
              {yLabelFormatter(tick)}
            </SvgText>
          );
        })}
        {yTicks.map((tick, i) => {
          const y = padTop + plotH - (tick / max) * plotH;
          return (
            <Line
              key={`grid-${i}`}
              x1={labelWidth + padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#EEF2F7"
              strokeWidth={1}
            />
          );
        })}
        {lines.map((l, li) => {
          const pts = points[li] || [];
          const id = `grad-${li}`;
          return (
            <G key={`line-${li}`}>
              {showArea && pts.length > 1 && (
                <>
                  <Defs>
                    <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={l.color} stopOpacity="0.22" />
                      <Stop offset="1" stopColor={l.color} stopOpacity="0.02" />
                    </LinearGradient>
                  </Defs>
                  <Path d={areaPath(pts)} fill={`url(#${id})`} />
                </>
              )}
              {pts.length > 1 && (
                <Path
                  d={linePath(pts)}
                  stroke={l.color}
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
            </G>
          );
        })}
        {points.map((pts, li) =>
          pts.map((p, i) => (
            <Circle
              key={`dot-${li}-${i}`}
              cx={p.x}
              cy={p.y}
              r={3}
              fill="#FFFFFF"
              stroke={lines[li]?.color || '#0D9488'}
              strokeWidth={2}
            />
          ))
        )}
      </Svg>
      <View
        style={[
          styles.xAxisRow,
          {
            left: labelWidth + padX,
            right: padX,
            height: padBottom,
            top: height - padBottom,
          },
        ]}
      >
        {xTicks.map((t, i) => (
          <Text key={i} style={styles.xLabel}>
            {t.label}
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  xAxisRow: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    alignItems: 'flex-start',
  },
  xLabel: {
    fontSize: 10,
    color: '#94A3B8',
    fontVariant: ['tabular-nums'],
  },
});

export default LineChart;
