import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

import { COLORS } from '../theme';

const PARTICLE_COUNT = 16;
const PARTICLE_COLORS = [COLORS.neonRose, COLORS.roseGold, COLORS.coral];

/** Deterministic pseudo random generator so the backdrop is stable between renders. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Slowly pulsing neural "dust" behind every screen. */
function BackdropBase() {
  const { width, height } = useWindowDimensions();
  const particles = useMemo(() => {
    const rand = seeded(42);
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: rand() * width,
      y: rand() * height,
      size: 2 + rand() * 3,
      color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
      duration: 2600 + rand() * 3200,
      delay: rand() * 2500,
      drift: 6 + rand() * 14,
    }));
  }, [width, height]);

  const values = useRef(Array.from({ length: PARTICLE_COUNT }, () => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = particles.map((p, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(p.delay),
          Animated.timing(values[i], { toValue: 1, duration: p.duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(values[i], { toValue: 0, duration: p.duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [particles, values]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            borderRadius: p.size / 2,
            backgroundColor: p.color,
            opacity: values[i].interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.5] }),
            transform: [{ translateY: values[i].interpolate({ inputRange: [0, 1], outputRange: [0, -p.drift] }) }],
          }}
        />
      ))}
    </View>
  );
}

export const Backdrop = memo(BackdropBase);
