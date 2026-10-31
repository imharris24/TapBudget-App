import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface ZoomableImageProps {
  uri: string;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
}

interface GestureState {
  baseScale: number;
  baseDistance: number;
  baseTranslateX: number;
  baseTranslateY: number;
  initialFocalX: number;
  initialFocalY: number;
}

export function ZoomableImage({ uri, style, accessibilityLabel }: ZoomableImageProps) {
  const { width } = useWindowDimensions();
  const [scale] = useState(() => new Animated.Value(1));
  const [translateX] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(0));
  const gestureRef = useRef<GestureState | null>(null);
  if (gestureRef.current === null) {
    gestureRef.current = {
      baseScale: 1,
      baseDistance: 0,
      baseTranslateX: 0,
      baseTranslateY: 0,
      initialFocalX: 0,
      initialFocalY: 0,
    };
  }
  const gesture = gestureRef.current;
  const [layoutHeight, setLayoutHeight] = useState(0);

  /* eslint-disable react-hooks/refs */
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const touches = event.nativeEvent.touches;
          if (touches.length >= 2) {
            gesture.baseScale = (scale as unknown as { __getValue: () => number }).__getValue();
            gesture.baseDistance = Math.hypot(
              (touches[0]?.pageX ?? 0) - (touches[1]?.pageX ?? 0),
              (touches[0]?.pageY ?? 0) - (touches[1]?.pageY ?? 0),
            );
            gesture.baseTranslateX = (
              translateX as unknown as { __getValue: () => number }
            ).__getValue();
            gesture.baseTranslateY = (
              translateY as unknown as { __getValue: () => number }
            ).__getValue();
          } else if (touches.length === 1) {
            gesture.baseTranslateX = (
              translateX as unknown as { __getValue: () => number }
            ).__getValue();
            gesture.baseTranslateY = (
              translateY as unknown as { __getValue: () => number }
            ).__getValue();
            gesture.initialFocalX = touches[0]?.pageX ?? 0;
            gesture.initialFocalY = touches[0]?.pageY ?? 0;
          }
        },
        onPanResponderMove: (event) => {
          const touches = event.nativeEvent.touches;
          if (touches.length >= 2) {
            const distance = Math.hypot(
              (touches[0]?.pageX ?? 0) - (touches[1]?.pageX ?? 0),
              (touches[0]?.pageY ?? 0) - (touches[1]?.pageY ?? 0),
            );
            const nextScale =
              gesture.baseDistance > 0
                ? gesture.baseScale * (distance / gesture.baseDistance)
                : gesture.baseScale;
            scale.setValue(clamp(nextScale, MIN_SCALE, MAX_SCALE));
          } else if (touches.length === 1) {
            const currentScale = (scale as unknown as { __getValue: () => number }).__getValue();
            if (currentScale > MIN_SCALE) {
              translateX.setValue(
                gesture.baseTranslateX + ((touches[0]?.pageX ?? 0) - gesture.initialFocalX),
              );
              translateY.setValue(
                gesture.baseTranslateY + ((touches[0]?.pageY ?? 0) - gesture.initialFocalY),
              );
            }
          }
        },
        onPanResponderRelease: () => {
          const currentScale = (scale as unknown as { __getValue: () => number }).__getValue();
          if (currentScale <= MIN_SCALE) {
            Animated.parallel([
              Animated.spring(scale, { toValue: MIN_SCALE, useNativeDriver: true }),
              Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
              Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
            ]).start();
          }
        },
      }),
    [scale, translateX, translateY, gesture],
  );
  /* eslint-enable react-hooks/refs */

  return (
    <View
      style={styles.container}
      onLayout={(event) => setLayoutHeight(event.nativeEvent.layout.height)}
      {...panResponder.panHandlers}
    >
      <Animated.Image
        source={{ uri }}
        accessibilityLabel={accessibilityLabel}
        resizeMode="contain"
        style={[
          styles.image,
          { width, height: layoutHeight },
          { transform: [{ translateX }, { translateY }, { scale }] },
          style,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  image: {
    flex: 1,
  },
});
