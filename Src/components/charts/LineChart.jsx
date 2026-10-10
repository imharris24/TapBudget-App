import { View, Text, StyleSheet } from 'react-native';
import { useRef, useState } from 'react';
import Svg, { G, Path, Line, Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { niceMax, shortNumber } from '../../utils/statsEngine';
import { rf } from '../../constants/responsive';
import Colors from '../../constants/colors';

const LineChart = ({
  lines = [],
  width,
  height = 180,
  yLabelFormatter = (v) => shortNumber(v),
  xLabelCount = 3,
  showArea = true,
  showDots: showDotsProp,
  padX: padXProp,
  labelWidth: labelWidthProp,
  padTop: padTopProp,
  padBottom: padBottomProp,
}) => {
  const [activePoint, setActivePoint] = useState(null);

  // locationX from onPress is unreliable on Android (and gives no drag
  // support), so track the gesture with responder events and convert pageX
  // into container-relative X using the measured window origin.
  const containerRef = useRef(null);
  const originXRef = useRef(0);

  const syncOrigin = () => {
    containerRef.current?.measureInWindow((x) => {
      if (typeof x === 'number') originXRef.current = x;
    });
  };

  const padX = padXProp ?? 6;
  const labelWidth = labelWidthProp ?? 42;
  const padTop = padTopProp ?? 12;
  const padBottom = padBottomProp ?? 22;
  const plotW = Math.max(50, width - labelWidth - padX);
  const plotH = Math.max(30, height - padTop - padBottom);

  const allValues = lines.flatMap((l) => l.data.map((d) => Number(d.value) || 0));
  const maxVal = Math.max(...allValues, 1);
  const max = niceMax(maxVal);

  const totalPoints = lines.reduce((sum, l) => sum + l.data.length, 0);
  const showDots = showDotsProp !== undefined ? showDotsProp : totalPoints <= 20;

  const yTicks = Array.from({ length: 4 }, (_, i) => (max / 3) * i);

  const points = lines.map((l) =>
    l.data.map((d, i) => ({
      x: labelWidth + padX + (plotW * i) / Math.max(1, l.data.length - 1),
      y: padTop + plotH - ((Number(d.value) || 0) / max) * plotH,
      label: d.label,
      value: Number(d.value) || 0,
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

  const handleTouch = (evt) => {
    const { pageX, locationX } = evt.nativeEvent;
    const x = typeof pageX === 'number' ? pageX - originXRef.current : locationX;
    let closest = null;
    let minDist = Infinity;
    points.forEach((linePoints, li) => {
      linePoints.forEach((p) => {
        const dist = Math.abs(p.x - x);
        if (dist < minDist) {
          minDist = dist;
          closest = { lineIndex: li, point: p, color: lines[li]?.color };
        }
      });
    });
    if (closest && minDist < 30) {
      setActivePoint(closest);
    } else {
      setActivePoint(null);
    }
  };

  return (
    <View
      ref={containerRef}
      onLayout={syncOrigin}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => true}
      onResponderGrant={(e) => {
        syncOrigin();
        handleTouch(e);
      }}
      onResponderMove={handleTouch}
      onResponderRelease={() => {}}
      onResponderTerminate={() => setActivePoint(null)}
      accessibilityRole="image"
      accessibilityLabel="Line chart, touch or drag to inspect values"
      style={{ width }}
    >
      <Svg width={width} height={height}>
        {yTicks.map((tick, i) => {
          const y = padTop + plotH - (tick / max) * plotH;
          return (
            <SvgText
              key={`ytick-${i}`}
              x={labelWidth - 4}
              y={y + 3}
              fontSize={rf(9)}
              fill={Colors.textMuted}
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
              stroke={Colors.borderLight}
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
        {showDots &&
          points.map((pts, li) =>
            pts.map((p, i) => (
              <Circle
                key={`dot-${li}-${i}`}
                cx={p.x}
                cy={p.y}
                r={3}
                fill={Colors.surface}
                stroke={lines[li]?.color || Colors.primary}
                strokeWidth={2}
              />
            ))
          )}
        {activePoint && (
          <G>
            <Line
              x1={activePoint.point.x}
              y1={padTop}
              x2={activePoint.point.x}
              y2={padTop + plotH}
              stroke={Colors.textMuted}
              strokeWidth={1}
              strokeDasharray="4,4"
            />
            <Circle
              cx={activePoint.point.x}
              cy={activePoint.point.y}
              r={5}
              fill={activePoint.color}
              stroke={Colors.surface}
              strokeWidth={2}
            />
          </G>
        )}
      </Svg>
      {activePoint && (
        <View
          style={[
            styles.tooltip,
            {
              left: Math.max(0, Math.min(width - 90, activePoint.point.x - 45)),
              top: activePoint.point.y - 40,
            },
          ]}
        >
          <Text style={[styles.tooltipValue, { color: activePoint.color }]}>
            {yLabelFormatter(activePoint.point.value)}
          </Text>
          <Text style={styles.tooltipLabel}>{activePoint.point.label}</Text>
        </View>
      )}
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
    fontSize: rf(10),
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tooltipValue: {
    fontSize: rf(13),
    fontWeight: '700',
  },
  tooltipLabel: {
    fontSize: rf(10),
    color: Colors.textSecondary,
  },
});

export default LineChart;
