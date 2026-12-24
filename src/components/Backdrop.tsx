import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';

import { COLORS } from '../theme';

const PARTICLE_COUNT = 16;
/** Particles closer than this (as a fraction of the screen width) are linked. */
const LINK_DISTANCE = 0.34;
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

  const links = useMemo(() => {
    const max = width * LINK_DISTANCE;
    const result: { x1: number; y1: number; x2: number; y2: number; opacity: number }[] = [];
    for (let a = 0; a < particles.length; a += 1) {
      for (let b = a + 1; b < particles.length; b += 1) {
        const dx = particles[a].x - particles[b].x;
        const dy = particles[a].y - particles[b].y;
        const distance = Math.hypot(dx, dy);
        if (distance < max) {
          result.push({
            x1: particles[a].x,
            y1: particles[a].y,
            x2: particles[b].x,
            y2: particles[b].y,
            opacity: 0.16 * (1 - distance / max),
          });
        }
      }
    }
    return result;
  }, [particles, width]);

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
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="bdTop" cx="50%" cy="0%" rx="85%" ry="55%">
            <Stop offset="0" stopColor={COLORS.neonRose} stopOpacity={0.16} />
            <Stop offset="1" stopColor={COLORS.neonRose} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="bdBottom" cx="100%" cy="100%" rx="80%" ry="50%">
            <Stop offset="0" stopColor={COLORS.coral} stopOpacity={0.09} />
            <Stop offset="1" stopColor={COLORS.coral} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#bdTop)" />
        <Rect x={0} y={0} width={width} height={height} fill="url(#bdBottom)" />
        {links.map((link, i) => (
          <Line key={i} x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} stroke={COLORS.roseGold} strokeOpacity={link.opacity} strokeWidth={1} />
        ))}
      </Svg>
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
