import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { BEAM_TRAVEL_MS, COLORS } from '../theme';
import { Glow } from './Glow';

export interface PixelPoint {
  x: number;
  y: number;
}

// ---------------------------------------------------------------------------
// Energy beam: a rose-gold projectile flying along a polyline with a fading trail
// ---------------------------------------------------------------------------

interface BeamFxProps {
  id: number;
  points: PixelPoint[];
  thickness: number;
  /** Time the head needs to reach the last point. Shorter for prism branches. */
  travelMs?: number;
  onDone: (id: number) => void;
}

/** Fraction of the animation spent travelling; the rest fades the trail out. */
const TRAVEL_PORTION = 0.62;

function BeamFxBase({ id, points, thickness, travelMs = BEAM_TRAVEL_MS, onDone }: BeamFxProps) {
  const progress = useRef(new Animated.Value(0)).current;

  const geometry = useMemo(() => {
    const lengths: number[] = [];
    let total = 0;
    for (let i = 0; i + 1 < points.length; i += 1) {
      const len = Math.abs(points[i + 1].x - points[i].x) + Math.abs(points[i + 1].y - points[i].y);
      lengths.push(len);
      total += len;
    }
    const safeTotal = Math.max(total, 1);
    const stops: number[] = [0];
    let acc = 0;
    for (const len of lengths) {
      acc += len;
      stops.push((acc / safeTotal) * TRAVEL_PORTION);
    }
    // Guarantee a strictly increasing input range for the interpolations.
    for (let i = 1; i < stops.length; i += 1) {
      if (stops[i] <= stops[i - 1]) {
        stops[i] = stops[i - 1] + 0.0001;
      }
    }
    return { lengths, stops };
  }, [points]);

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: travelMs / TRAVEL_PORTION,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start(() => onDone(id));
    return () => animation.stop();
  }, [id, onDone, progress, travelMs]);

  if (points.length < 2) {
    return null;
  }

  const { stops } = geometry;
  const lastStop = stops[stops.length - 1];
  const translateX = progress.interpolate({
    inputRange: [...stops, Math.max(1, lastStop + 0.0001)],
    outputRange: [...points.map((p) => p.x), points[points.length - 1].x],
    extrapolate: 'clamp',
  });
  const translateY = progress.interpolate({
    inputRange: [...stops, Math.max(1, lastStop + 0.0001)],
    outputRange: [...points.map((p) => p.y), points[points.length - 1].y],
    extrapolate: 'clamp',
  });
  const headOpacity = progress.interpolate({
    inputRange: [0, lastStop * 0.9, lastStop + 0.02, 1],
    outputRange: [1, 1, 0, 0],
    extrapolate: 'clamp',
  });
  const trailOpacity = progress.interpolate({
    inputRange: [0, lastStop, 1],
    outputRange: [0.85, 0.65, 0],
    extrapolate: 'clamp',
  });

  const headSize = thickness * 5;
  const glowSize = thickness * 12;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {points.slice(0, -1).map((start, i) => {
        const end = points[i + 1];
        const horizontal = start.y === end.y;
        const forward = horizontal ? end.x >= start.x : end.y >= start.y;
        const left = Math.min(start.x, end.x) - (horizontal ? 0 : thickness / 2);
        const top = Math.min(start.y, end.y) - (horizontal ? thickness / 2 : 0);
        const width = horizontal ? Math.abs(end.x - start.x) : thickness;
        const height = horizontal ? thickness : Math.abs(end.y - start.y);
        const grow = progress.interpolate({
          inputRange: [stops[i], stops[i + 1]],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        });
        const origin = horizontal ? (forward ? 'left' : 'right') : forward ? 'top' : 'bottom';
        return (
          <Animated.View
            key={i}
            style={[
              styles.trail,
              {
                left,
                top,
                width: Math.max(width, 1),
                height: Math.max(height, 1),
                borderRadius: thickness / 2,
                opacity: trailOpacity,
                transformOrigin: origin,
                transform: horizontal ? [{ scaleX: grow }] : [{ scaleY: grow }],
              },
            ]}
          />
        );
      })}
      <Animated.View
        style={[
          styles.head,
          {
            width: glowSize,
            height: glowSize,
            marginLeft: -glowSize / 2,
            marginTop: -glowSize / 2,
            opacity: headOpacity,
            transform: [{ translateX }, { translateY }],
          },
        ]}
      >
        <Glow size={glowSize} color={COLORS.roseGold} intensity={0.9} />
        <View
          style={[
            styles.core,
            { width: headSize, height: headSize, borderRadius: headSize / 2, left: (glowSize - headSize) / 2, top: (glowSize - headSize) / 2 },
          ]}
        />
      </Animated.View>
    </View>
  );
}

export const BeamFx = memo(BeamFxBase);

// ---------------------------------------------------------------------------
// Explosion: expanding neon-rose ring, flash and sparks
// ---------------------------------------------------------------------------

interface ExplosionFxProps {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  onDone: (id: number) => void;
}

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300].map((deg) => (deg * Math.PI) / 180);

function ExplosionFxBase({ id, x, y, size, color, onDone }: ExplosionFxProps) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(t, {
      toValue: 1,
      duration: 560,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(() => onDone(id));
    return () => animation.stop();
  }, [id, onDone, t]);

  const ring = size * 0.9;
  const ringScale = t.interpolate({ inputRange: [0, 1], outputRange: [0.25, 2.3] });
  const ringOpacity = t.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] });
  const flashScale = t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.5, 1.25, 1.4] });
  const flashOpacity = t.interpolate({ inputRange: [0, 0.1, 0.55], outputRange: [0.9, 1, 0], extrapolate: 'clamp' });
  const sparkOpacity = t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] });
  const sparkDistance = size * 0.95;
  const sparkSize = Math.max(3, size * 0.07);

  return (
    <View pointerEvents="none" style={[styles.anchor, { left: x, top: y }]}>
      <Animated.View
        style={[styles.centerAbs, { width: size * 1.6, height: size * 1.6, marginLeft: -size * 0.8, marginTop: -size * 0.8, opacity: flashOpacity, transform: [{ scale: flashScale }] }]}
      >
        <Glow size={size * 1.6} color={color} intensity={0.95} />
      </Animated.View>
      <Animated.View
        style={[
          styles.centerAbs,
          styles.ring,
          {
            width: ring,
            height: ring,
            marginLeft: -ring / 2,
            marginTop: -ring / 2,
            borderRadius: ring / 2,
            borderColor: color,
            borderWidth: Math.max(2, size * 0.05),
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      {SPARK_ANGLES.map((angle, i) => (
        <Animated.View
          key={i}
          style={[
            styles.centerAbs,
            {
              width: sparkSize,
              height: sparkSize,
              marginLeft: -sparkSize / 2,
              marginTop: -sparkSize / 2,
              borderRadius: sparkSize / 2,
              backgroundColor: i % 2 === 0 ? COLORS.projectileCore : COLORS.roseGold,
              opacity: sparkOpacity,
              transform: [
                { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * sparkDistance] }) },
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * sparkDistance] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

export const ExplosionFx = memo(ExplosionFxBase);

const styles = StyleSheet.create({
  trail: {
    position: 'absolute',
    backgroundColor: COLORS.roseGold,
    shadowColor: COLORS.roseGold,
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
  head: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  core: {
    position: 'absolute',
    backgroundColor: COLORS.projectileCore,
  },
  anchor: {
    position: 'absolute',
    width: 0,
    height: 0,
  },
  centerAbs: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  ring: {
    backgroundColor: 'transparent',
  },
});
