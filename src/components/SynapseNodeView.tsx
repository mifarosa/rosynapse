import { memo, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

import type { Direction, SynapseNode } from '../types';
import { COLORS } from '../theme';
import { Glow } from './Glow';

interface SynapseNodeViewProps {
  node: SynapseNode;
  cellSize: number;
  exploded: boolean;
  /** Rotator hit counter as currently displayed. */
  hits: number;
  /** Increments every time a beam bounces off this mirror. */
  flashCount: number;
  /** Shared 0..1 breathing value for idle glow. */
  breath: Animated.Value;
  interactive: boolean;
  /** Delay (ms) before the node pops in when the board appears. */
  introDelay: number;
  /** Shows a pulsing hint ring around the node. */
  hinted: boolean;
  onPress: (id: string) => void;
}

/** Unit vectors for N, E, S, W in screen space. */
const VECTORS: Record<Direction, [number, number]> = {
  0: [0, -1],
  1: [1, 0],
  2: [0, 1],
  3: [-1, 0],
};

function arrowPoints(dir: Direction, size: number): string {
  const c = size / 2;
  const [vx, vy] = VECTORS[dir];
  // Perpendicular vector for the arrow base.
  const px = -vy;
  const py = vx;
  const tip = size * 0.45;
  const base = size * 0.31;
  const half = size * 0.1;
  const points = [
    [c + vx * tip, c + vy * tip],
    [c + vx * base + px * half, c + vy * base + py * half],
    [c + vx * base - px * half, c + vy * base - py * half],
  ];
  return points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

function ArrowLayer({ dirs, size, color }: { dirs: Direction[]; size: number; color: string }) {
  return (
    <Svg width={size} height={size} pointerEvents="none">
      {dirs.map((dir) => (
        <Polygon key={dir} points={arrowPoints(dir, size)} fill={color} stroke={COLORS.projectileCore} strokeWidth={0.8} strokeOpacity={0.6} />
      ))}
    </Svg>
  );
}

function HintRing({ size }: { size: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const ring = size * 0.9;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.hintRing,
        {
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          left: (size - ring) / 2,
          top: (size - ring) / 2,
          opacity: pulse.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.5] }) }],
        },
      ]}
    />
  );
}

function SynapseNodeViewBase({
  node,
  cellSize,
  exploded,
  hits,
  flashCount,
  breath,
  interactive,
  introDelay,
  hinted,
  onPress,
}: SynapseNodeViewProps) {
  const appear = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(exploded ? 1 : 0)).current;
  const rotation = useRef(new Animated.Value(node.kind === 'rotator' && hits > 0 ? 1 : 0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(introDelay),
      Animated.spring(appear, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 12 }),
    ]);
    anim.start();
    return () => anim.stop();
    // The intro plays once per mount (the board remounts on reset).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    Animated.timing(pop, {
      toValue: exploded ? 1 : 0,
      duration: exploded ? 200 : 0,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [exploded, pop]);

  useEffect(() => {
    if (node.kind !== 'rotator') {
      return;
    }
    Animated.spring(rotation, {
      toValue: hits > 0 ? 1 : 0,
      useNativeDriver: true,
      speed: 14,
      bounciness: 9,
    }).start();
  }, [hits, node.kind, rotation]);

  useEffect(() => {
    if (flashCount === 0) {
      return;
    }
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [flashCount, flash]);

  const size = cellSize;
  const left = node.col * cellSize;
  const top = node.row * cellSize;

  const nodeOpacity = Animated.multiply(
    appear.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    pop.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
  );
  const nodeScale = Animated.multiply(
    Animated.multiply(press, appear),
    pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }),
  );

  if (node.kind === 'mirror') {
    const isSlash = node.mirror === '/';
    const a = size * 0.16;
    const b = size * 0.84;
    const [x1, y1, x2, y2] = isSlash ? [a, b, b, a] : [a, a, b, b];
    // Mirrors never need to explode, but they shatter as a finale once the board is cleared.
    return (
      <Animated.View
        pointerEvents="none"
        style={[styles.cell, { left, top, width: size, height: size, opacity: nodeOpacity, transform: [{ scale: nodeScale }] }]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, { opacity: flash }]}>
          <Glow size={size * 1.2} color={COLORS.roseGold} intensity={0.75} />
        </Animated.View>
        <Svg width={size} height={size}>
          <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS.roseGold} strokeOpacity={0.25} strokeWidth={size * 0.2} strokeLinecap="round" />
          <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS.roseGold} strokeWidth={size * 0.075} strokeLinecap="round" />
          <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={COLORS.projectileCore} strokeOpacity={0.8} strokeWidth={size * 0.022} strokeLinecap="round" />
          <Circle cx={x1} cy={y1} r={size * 0.05} fill={COLORS.roseGold} />
          <Circle cx={x2} cy={y2} r={size * 0.05} fill={COLORS.roseGold} />
        </Svg>
      </Animated.View>
    );
  }

  if (node.kind === 'prism') {
    const c = size / 2;
    const r = size * 0.3;
    const diamond = `${c},${c - r} ${c + r},${c} ${c},${c + r} ${c - r},${c}`;
    const inner = r * 0.45;
    // Like mirrors, prisms are passive and only shatter in the finale.
    return (
      <Animated.View
        pointerEvents="none"
        style={[styles.cell, { left, top, width: size, height: size, opacity: nodeOpacity, transform: [{ scale: nodeScale }] }]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, { opacity: flash }]}>
          <Glow size={size * 1.25} color={COLORS.prism} intensity={0.8} />
        </Animated.View>
        <Svg width={size} height={size}>
          <Polygon points={diamond} fill={COLORS.prismDim} fillOpacity={0.35} stroke={COLORS.prism} strokeOpacity={0.3} strokeWidth={size * 0.12} strokeLinejoin="round" />
          <Polygon points={diamond} fill="none" stroke={COLORS.prism} strokeWidth={size * 0.05} strokeLinejoin="round" />
          {/* Facets hint at the split: the two diagonals of the gem. */}
          <Line x1={c - r} y1={c} x2={c + r} y2={c} stroke={COLORS.prism} strokeOpacity={0.45} strokeWidth={size * 0.018} />
          <Line x1={c} y1={c - r} x2={c} y2={c + r} stroke={COLORS.prism} strokeOpacity={0.45} strokeWidth={size * 0.018} />
          <Polygon points={`${c},${c - inner} ${c + inner},${c} ${c},${c + inner} ${c - inner},${c}`} fill={COLORS.prism} />
          <Circle cx={c} cy={c} r={size * 0.035} fill={COLORS.projectileCore} />
        </Svg>
      </Animated.View>
    );
  }

  const isRotator = node.kind === 'rotator';
  const isQuad = node.initialDirs.length === 4;
  const accent = isRotator ? COLORS.coral : COLORS.neonRose;
  const accentDim = isRotator ? COLORS.coralDim : COLORS.neonRoseDim;
  const c = size / 2;
  const bodyR = size * 0.235;
  const glowOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.85] });
  const arrowRotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isRotator ? 'Dönen sinaps' : 'Sinaps'}
      disabled={!interactive || exploded}
      onPress={() => onPress(node.id)}
      onPressIn={() => Animated.spring(press, { toValue: 0.88, useNativeDriver: true, speed: 50 }).start()}
      onPressOut={() => Animated.spring(press, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 10 }).start()}
      style={[styles.cell, { left, top, width: size, height: size }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: nodeOpacity, transform: [{ scale: nodeScale }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.centered, { opacity: glowOpacity }]}>
          <Glow size={size * 1.15} color={accent} intensity={0.55} />
        </Animated.View>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Circle cx={c} cy={c} r={bodyR} fill="#1A0C14" stroke={accent} strokeWidth={size * 0.04} />
          {isRotator ? (
            <Circle
              cx={c}
              cy={c}
              r={bodyR + size * 0.07}
              fill="none"
              stroke={accent}
              strokeOpacity={0.75}
              strokeWidth={size * 0.025}
              strokeDasharray={`${size * 0.07} ${size * 0.05}`}
            />
          ) : null}
          {isQuad ? <Circle cx={c} cy={c} r={bodyR * 0.62} fill="none" stroke={COLORS.roseGold} strokeWidth={size * 0.02} /> : null}
          <Circle cx={c} cy={c} r={bodyR * 0.42} fill={accent} />
          <Circle cx={c} cy={c} r={bodyR * 0.18} fill={COLORS.projectileCore} />
          {isRotator
            ? [0, 1].map((i) => (
                <Circle
                  key={i}
                  cx={c + (i === 0 ? -1 : 1) * size * 0.075}
                  cy={c + bodyR * 0.66}
                  r={size * 0.028}
                  fill={hits > i ? COLORS.projectileCore : accentDim}
                />
              ))
            : null}
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: arrowRotate }] }]}>
          <ArrowLayer dirs={node.initialDirs} size={size} color={accent} />
        </Animated.View>
      </Animated.View>
      {hinted && !exploded ? <HintRing size={size} /> : null}
    </Pressable>
  );
}

export const SynapseNodeView = memo(SynapseNodeViewBase);

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintRing: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: COLORS.neonRose,
    shadowColor: COLORS.neonRose,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
});
