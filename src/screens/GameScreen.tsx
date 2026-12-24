import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';

import { ADS_SUPPORTED, showRewardedForHint, useAdsReady } from '../ads';
import { BeamFx, ExplosionFx, type PixelPoint } from '../components/Effects';
import { NeonButton } from '../components/NeonButton';
import { SynapseNodeView } from '../components/SynapseNodeView';
import { LEVEL_COUNT, getLevel } from '../data/levels';
import {
  countSynapses,
  createBoard,
  isSynapse,
  isTappable,
  nodeId,
  pathLength,
  runChain,
  findMinTaps,
} from '../engine/gameEngine';
import { BEAM_TRAVEL_MS, COLORS, FONTS, WAVE_MS } from '../theme';
import type { BeamTrace, BoardState, ChainResult, ChainWave, GridPos } from '../types';
import { comboHaptic, failHaptic, selectionHaptic, successHaptic, tapHaptic, warningHaptic } from '../utils/haptics';
import { playComboNote, playEffect } from '../utils/sound';

type Phase = 'idle' | 'running' | 'won' | 'lost';

/** Boards at least this large use the compact frame. */
const BIG_BOARD_SIZE = 8;

interface NodeDisplay {
  exploded: boolean;
  hits: number;
}

interface BeamItem {
  id: number;
  points: PixelPoint[];
  travelMs: number;
}

interface ExplosionItem {
  id: number;
  x: number;
  y: number;
  color: string;
  /** Effect size in px (defaults to one cell). */
  size?: number;
}

interface GameScreenProps {
  levelIndex: number;
  onBack: () => void;
  onNextLevel: () => void;
  onHome: () => void;
  /** Called once when the level is cleared. */
  onComplete: (levelId: number, tapsUsed: number, bestCombo: number) => void;
}

function initialDisplay(board: BoardState): Record<string, NodeDisplay> {
  const display: Record<string, NodeDisplay> = {};
  for (const id of board.order) {
    display[id] = { exploded: false, hits: 0 };
  }
  return display;
}

/** Cumulative path length (in cells) at every polyline point. */
function cumulativeLengths(path: GridPos[]): number[] {
  const result = [0];
  for (let i = 1; i < path.length; i += 1) {
    const step = Math.abs(path[i].row - path[i - 1].row) + Math.abs(path[i].col - path[i - 1].col);
    result.push(result[i - 1] + step);
  }
  return result;
}

/**
 * Start delay and travel time (ms) of a beam segment inside one wave. All segments of a
 * split beam share one speed, so the whole tree still lands within BEAM_TRAVEL_MS.
 */
function segmentTiming(beam: BeamTrace): { delay: number; travel: number } {
  const total = Math.max(beam.treeDistance, 1);
  return {
    delay: (beam.startDistance / total) * BEAM_TRAVEL_MS,
    travel: (Math.max(1, pathLength(beam.path)) / total) * BEAM_TRAVEL_MS,
  };
}

/** Cap for the in-game hint search so a hint never freezes the UI on big boards. */
const HINT_MAX_STATES = 600;

export function GameScreen({ levelIndex, onBack, onNextLevel, onHome, onComplete }: GameScreenProps) {
  const insets = useSafeAreaInsets();
  const level = getLevel(levelIndex);
  const isLastLevel = levelIndex >= LEVEL_COUNT - 1;

  const initialBoard = useMemo(() => createBoard(level.layout), [level.layout]);
  const totalSynapses = useMemo(() => countSynapses(initialBoard), [initialBoard]);

  const boardRef = useRef<BoardState>(initialBoard);
  const [attempt, setAttempt] = useState(0);
  const attemptRef = useRef(0);
  const [display, setDisplay] = useState<Record<string, NodeDisplay>>(() => initialDisplay(initialBoard));
  const [mirrorFlash, setMirrorFlash] = useState<Record<string, number>>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [tapsLeft, setTapsLeft] = useState(level.taps);
  const [combo, setCombo] = useState(0);
  const [beams, setBeams] = useState<BeamItem[]>([]);
  const [explosions, setExplosions] = useState<ExplosionItem[]>([]);
  const remaining = useMemo(
    () => initialBoard.order.filter((id) => isSynapse(initialBoard.nodes[id]) && !display[id]?.exploded).length,
    [display, initialBoard],
  );
  const [boardArea, setBoardArea] = useState({ width: 0, height: 0 });
  const [hintId, setHintId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [floatCombo, setFloatCombo] = useState(0);
  const adsReady = useAdsReady();

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fxId = useRef(0);
  const bestComboRef = useRef(0);
  const tapsUsedRef = useRef(0);
  /** Node ids tapped in the current attempt, used to follow the stored solution for hints. */
  const tappedRef = useRef<string[]>([]);

  const breath = useRef(new Animated.Value(0)).current;
  const comboPop = useRef(new Animated.Value(0)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const resetPulse = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  // Board geometry -----------------------------------------------------------
  // Big boards (8x8, 9x9) get a thinner frame and let the board area bleed into the screen
  // padding, so cells stay as large as possible.
  const compact = initialBoard.size >= BIG_BOARD_SIZE;
  const framePad = compact ? 4 : 7;
  const boardSize = Math.max(0, Math.floor(Math.min(boardArea.width - 2 * framePad - 10, boardArea.height - 8)));
  const cell = initialBoard.size > 0 ? boardSize / initialBoard.size : 0;

  const toPixel = useCallback(
    (pos: GridPos): PixelPoint => ({
      x: Math.max(0, Math.min(boardSize, (pos.col + 0.5) * cell)),
      y: Math.max(0, Math.min(boardSize, (pos.row + 0.5) * cell)),
    }),
    [boardSize, cell],
  );

  // Animations ----------------------------------------------------------------
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breath, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breath]);

  useEffect(() => {
    if (phase !== 'lost') {
      resetPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(resetPulse, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(resetPulse, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, resetPulse]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const schedule = useCallback((delay: number, task: () => void) => {
    const token = attemptRef.current;
    const handle = setTimeout(() => {
      // Ignore callbacks from an attempt that was reset meanwhile.
      if (token === attemptRef.current) {
        task();
      }
    }, delay);
    timers.current.push(handle);
  }, []);

  const removeBeam = useCallback((id: number) => {
    setBeams((list) => list.filter((item) => item.id !== id));
  }, []);

  const removeExplosion = useCallback((id: number) => {
    setExplosions((list) => list.filter((item) => item.id !== id));
  }, []);

  // Chain playback -------------------------------------------------------------
  const bumpCombo = useCallback(
    (value: number) => {
      setCombo(value);
      comboPop.setValue(0);
      Animated.spring(comboPop, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 14 }).start();
    },
    [comboPop],
  );

  const playBeamSideEffects = useCallback(
    (beam: BeamTrace, soundsUsed: { mirror: boolean; prism: boolean }) => {
      const { delay, travel } = segmentTiming(beam);
      const lengths = cumulativeLengths(beam.path);
      const total = Math.max(lengths[lengths.length - 1], 1);
      // Flashes a passive node when the beam head reaches it; one sound per kind and wave.
      const flashAt = (nodeId: string, at: number, sound: 'mirror' | 'prism') => {
        const playSound = !soundsUsed[sound];
        soundsUsed[sound] = true;
        schedule(at, () => {
          setMirrorFlash((flashes) => ({ ...flashes, [nodeId]: (flashes[nodeId] ?? 0) + 1 }));
          if (playSound) {
            playEffect(sound);
          }
        });
      };
      // Mirror n sits at path point n + 1.
      beam.mirrorIds.forEach((mirrorId, index) => flashAt(mirrorId, delay + (lengths[index + 1] / total) * travel, 'mirror'));
      if (beam.outcome === 'split' && beam.targetId !== null) {
        flashAt(beam.targetId, delay + travel, 'prism');
      }
    },
    [schedule],
  );

  const applyWave = useCallback(
    (wave: ChainWave, runningCombo: number) => {
      const board = boardRef.current;

      setDisplay((current) => {
        const next = { ...current };
        for (const id of wave.exploded) {
          next[id] = { ...next[id], exploded: true };
        }
        return next;
      });

      const newExplosions: ExplosionItem[] = wave.exploded.map((id) => {
        const node = board.nodes[id];
        const point = toPixel(node);
        fxId.current += 1;
        return {
          id: fxId.current,
          x: point.x,
          y: point.y,
          color: node.kind === 'rotator' ? COLORS.coral : COLORS.neonRose,
        };
      });
      // Prism branches appear once the beam head reaches their prism.
      const newBeams: BeamItem[] = [];
      for (const beam of wave.beams) {
        const { delay, travel } = segmentTiming(beam);
        fxId.current += 1;
        const item: BeamItem = { id: fxId.current, points: beam.path.map(toPixel), travelMs: travel };
        if (delay > 0) {
          schedule(delay, () => setBeams((list) => [...list, item]));
        } else {
          newBeams.push(item);
        }
      }
      setExplosions((list) => [...list, ...newExplosions]);
      setBeams((list) => [...list, ...newBeams]);

      playComboNote(wave.index);
      comboHaptic(wave.index);
      bumpCombo(runningCombo);

      // Big chains get louder visuals: a floating multiplier and a growing screen shake.
      if (runningCombo >= 3) {
        setFloatCombo(runningCombo);
        floatAnim.setValue(0);
        Animated.timing(floatAnim, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      }
      if (wave.index >= 3) {
        const amplitude = Math.min(7, 1.5 + wave.index * 0.8);
        Animated.sequence([
          Animated.timing(shake, { toValue: amplitude, duration: 35, useNativeDriver: true }),
          Animated.timing(shake, { toValue: -amplitude, duration: 50, useNativeDriver: true }),
          Animated.timing(shake, { toValue: amplitude * 0.5, duration: 45, useNativeDriver: true }),
          Animated.timing(shake, { toValue: 0, duration: 40, useNativeDriver: true }),
        ]).start();
      }

      const soundsUsed = { mirror: false, prism: false };
      wave.beams.forEach((beam) => playBeamSideEffects(beam, soundsUsed));

      if (wave.charges.length > 0) {
        schedule(BEAM_TRAVEL_MS, () => {
          setDisplay((current) => {
            const next = { ...current };
            for (const charge of wave.charges) {
              next[charge.nodeId] = { ...next[charge.nodeId], hits: charge.hits };
            }
            return next;
          });
          if (wave.rotations.length > 0) {
            playEffect('rotate');
          }
        });
      }

    },
    [bumpCombo, floatAnim, playBeamSideEffects, schedule, shake, toPixel],
  );

  const finishChain = useCallback(
    (result: ChainResult, tapsAfter: number) => {
      boardRef.current = result.board;
      bestComboRef.current = Math.max(bestComboRef.current, result.explodedCount);

      if (result.cleared) {
        // Finale: mirrors and prisms shatter once every synapse is gone.
        const passive = result.board.order.filter((id) => !isSynapse(result.board.nodes[id]));
        if (passive.length > 0) {
          setDisplay((current) => {
            const next = { ...current };
            for (const id of passive) {
              next[id] = { ...next[id], exploded: true };
            }
            return next;
          });
          setExplosions((list) => [
            ...list,
            ...passive.map((id) => {
              const node = result.board.nodes[id];
              const point = toPixel(node);
              fxId.current += 1;
              return { id: fxId.current, x: point.x, y: point.y, color: node.kind === 'prism' ? COLORS.prism : COLORS.roseGold };
            }),
          ]);
        }
        // Celebration bursts from the centre of the board.
        const centre = boardSize / 2;
        [COLORS.neonRose, COLORS.roseGold, COLORS.coral].forEach((color, i) => {
          schedule(i * 140, () => {
            fxId.current += 1;
            const id = fxId.current;
            setExplosions((list) => [...list, { id, x: centre, y: centre, color, size: boardSize * (0.35 + i * 0.12) }]);
          });
        });
        playEffect('win');
        successHaptic();
        setPhase('won');
        onComplete(level.id, tapsUsedRef.current, bestComboRef.current);
        schedule(passive.length > 0 ? 650 : 450, () => {
          Animated.timing(overlayAnim, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
        });
        return;
      }

      if (tapsAfter <= 0) {
        playEffect('fail');
        failHaptic();
        setPhase('lost');
        return;
      }
      setPhase('idle');
    },
    [boardSize, level.id, onComplete, overlayAnim, schedule, toPixel],
  );

  const handleNodePress = useCallback(
    (id: string) => {
      if (phase !== 'idle' || tapsLeft <= 0 || !isTappable(boardRef.current, id)) {
        return;
      }
      setHintId(null);
      setNotice(null);
      const result = runChain(boardRef.current, id);
      const tapsAfter = tapsLeft - 1;
      tapsUsedRef.current += 1;
      tappedRef.current = [...tappedRef.current, id];
      setTapsLeft(tapsAfter);
      setPhase('running');
      tapHaptic();
      playEffect('tap');

      // The chain is simulated instantly, then replayed wave by wave on a fixed beat.
      let runningCombo = 0;
      result.waves.forEach((wave) => {
        runningCombo += wave.exploded.length;
        const comboAtWave = runningCombo;
        schedule(wave.index * WAVE_MS, () => applyWave(wave, comboAtWave));
      });
      const lastWave = Math.max(0, result.waves.length - 1);
      schedule(lastWave * WAVE_MS + BEAM_TRAVEL_MS + 140, () => finishChain(result, tapsAfter));
    },
    [applyWave, finishChain, phase, schedule, tapsLeft],
  );

  const handleReset = useCallback(() => {
    clearTimers();
    attemptRef.current += 1;
    setAttempt(attemptRef.current);
    boardRef.current = initialBoard;
    tapsUsedRef.current = 0;
    tappedRef.current = [];
    bestComboRef.current = 0;
    setDisplay(initialDisplay(initialBoard));
    setMirrorFlash({});
    setBeams([]);
    setExplosions([]);
    setTapsLeft(level.taps);
    setCombo(0);
    setHintId(null);
    setNotice(null);
    setPhase('idle');
    overlayAnim.setValue(0);
    playEffect('reset');
    selectionHaptic();
  }, [clearTimers, initialBoard, level.taps, overlayAnim]);

  // Hints ----------------------------------------------------------------------
  const revealHint = useCallback(() => {
    const stored = level.solution.map(([row, col]) => nodeId(row, col));
    const tapped = tappedRef.current;
    const onStoredPath = tapped.length < stored.length && tapped.every((id, i) => id === stored[i]);
    let firstTap: string | null = null;
    if (onStoredPath) {
      // Still following the verified solution: the next step is instant and always correct.
      firstTap = stored[tapped.length];
    } else {
      const result = findMinTaps(boardRef.current, tapsLeft, HINT_MAX_STATES);
      if (result.truncated) {
        setNotice('Bu konumdan ipucu çıkmadı. Sıfırla ve yeniden iste.');
        warningHaptic();
        return;
      }
      firstTap = result.solution && result.solution.length > 0 ? result.solution[0] : null;
    }
    if (firstTap === null) {
      setNotice('Bu durumdan çıkış yok. Sıfırla ve baştan dene.');
      warningHaptic();
      return;
    }
    setHintId(firstTap);
    setNotice(tapped.length === 0 ? 'Parlayan sinapsla başla.' : 'Sıradaki adım: parlayan sinaps.');
    playEffect('mirror');
    selectionHaptic();
  }, [level.solution, tapsLeft]);

  const handleHint = useCallback(async () => {
    if (phase !== 'idle' || hintBusy) {
      return;
    }
    if (ADS_SUPPORTED && adsReady) {
      setHintBusy(true);
      const outcome = await showRewardedForHint();
      setHintBusy(false);
      if (outcome === 'dismissed') {
        setNotice('İpucu için reklamı sonuna kadar izlemelisin.');
        return;
      }
    }
    revealHint();
  }, [adsReady, hintBusy, phase, revealHint]);

  // Tutorial: on the very first level, point at the right synapse if the player hesitates.
  useEffect(() => {
    if (level.id !== 1 || level.solution.length === 0) {
      return;
    }
    const [row, col] = level.solution[0];
    schedule(3200, () => {
      if (tapsUsedRef.current === 0) {
        setHintId(nodeId(row, col));
      }
    });
  }, [attempt, level.id, level.solution, schedule]);

  const onBoardLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBoardArea((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  // Rendering -----------------------------------------------------------------
  const gridLines = useMemo(() => {
    if (cell <= 0) {
      return null;
    }
    const n = initialBoard.size;
    const lines = [];
    for (let i = 1; i < n; i += 1) {
      lines.push(
        <Line key={`h${i}`} x1={0} y1={i * cell} x2={boardSize} y2={i * cell} stroke={COLORS.gridLine} strokeWidth={1} />,
        <Line key={`v${i}`} x1={i * cell} y1={0} x2={i * cell} y2={boardSize} stroke={COLORS.gridLine} strokeWidth={1} />,
      );
    }
    const dots = [];
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        dots.push(<Circle key={`d${r}-${c}`} cx={(c + 0.5) * cell} cy={(r + 0.5) * cell} r={Math.max(1.5, cell * 0.03)} fill={COLORS.gridDot} />);
      }
    }
    return (
      <Svg width={boardSize} height={boardSize} style={StyleSheet.absoluteFill} pointerEvents="none">
        {lines}
        {dots}
      </Svg>
    );
  }, [boardSize, cell, initialBoard.size]);

  const comboScale = comboPop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const overlayTranslate = overlayAnim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] });
  const resetGlow = resetPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });

  const statusText =
    phase === 'lost'
      ? 'Zincir koptu. Sıfırla ve yeni bir başlangıç dene.'
      : phase === 'won'
        ? 'Tüm sinapslar ateşlendi!'
        : phase === 'running'
          ? 'Zincir ilerliyor...'
          : `Kalan sinaps: ${remaining} / ${totalSynapses}`;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Bölümlere dön" onPress={onBack} hitSlop={12} style={styles.backButton}>
          <Text style={styles.backText}>‹  BÖLÜMLER</Text>
        </Pressable>
        <Text style={styles.levelCounter}>
          {level.id} / {LEVEL_COUNT}
        </Text>
      </View>

      <View style={styles.header}>
        <Text style={styles.title}>{level.title.toLocaleUpperCase('tr-TR')}</Text>
        <Text style={styles.hint}>{level.hint}</Text>
      </View>

      <View style={styles.tapRow}>
        <Text style={styles.tapLabel}>TETİK</Text>
        {Array.from({ length: level.taps }, (_, i) => (
          <View key={i} style={[styles.tapPip, i < tapsLeft ? styles.tapPipOn : styles.tapPipOff]} />
        ))}
        <Animated.View style={[styles.comboBadge, { opacity: combo > 1 ? 1 : 0, transform: [{ scale: comboScale }] }]}>
          <Text style={styles.comboText}>KOMBO ×{combo}</Text>
        </Animated.View>
      </View>

      <View style={[styles.boardArea, compact && styles.boardAreaBleed]} onLayout={onBoardLayout}>
        {boardSize > 0 ? (
          <Animated.View
            style={[
              styles.boardFrame,
              { padding: framePad, width: boardSize + 2 * framePad + 2, height: boardSize + 2 * framePad + 2, transform: [{ translateX: shake }] },
            ]}
          >
            <View key={attempt} style={{ width: boardSize, height: boardSize }}>
              {gridLines}
              {initialBoard.order.map((id) => {
                const node = initialBoard.nodes[id];
                const state = display[id] ?? { exploded: false, hits: 0 };
                return (
                  <SynapseNodeView
                    key={id}
                    node={node}
                    cellSize={cell}
                    exploded={state.exploded}
                    hits={state.hits}
                    flashCount={mirrorFlash[id] ?? 0}
                    breath={breath}
                    interactive={phase === 'idle'}
                    introDelay={attempt === 0 ? 120 + (node.row + node.col) * 45 : (node.row + node.col) * 18}
                    hinted={hintId === id}
                    onPress={handleNodePress}
                  />
                );
              })}
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {beams.map((beam) => (
                  <BeamFx key={beam.id} id={beam.id} points={beam.points} travelMs={beam.travelMs} thickness={Math.max(2, cell * 0.05)} onDone={removeBeam} />
                ))}
                {explosions.map((fx) => (
                  <ExplosionFx key={fx.id} id={fx.id} x={fx.x} y={fx.y} size={fx.size ?? cell} color={fx.color} onDone={removeExplosion} />
                ))}
                {floatCombo >= 3 ? (
                  <Animated.Text
                    style={[
                      styles.floatCombo,
                      {
                        width: boardSize,
                        top: boardSize / 2 - 40,
                        opacity: floatAnim.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                        transform: [
                          { translateY: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [10, -30] }) },
                          { scale: floatAnim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.15, 1] }) },
                        ],
                      },
                    ]}
                  >
                    ×{floatCombo}
                  </Animated.Text>
                ) : null}
              </View>
            </View>
          </Animated.View>
        ) : null}
      </View>

      <Text style={[styles.status, phase === 'lost' && styles.statusLost, notice !== null && phase === 'idle' && styles.statusNotice]}>
        {notice !== null && phase === 'idle' ? notice : statusText}
      </Text>

      <View style={styles.bottom}>
        <NeonButton
          label={hintBusy ? '...' : ADS_SUPPORTED && adsReady ? 'İPUCU ▶' : 'İPUCU'}
          variant="ghost"
          disabled={phase !== 'idle' || hintBusy}
          onPress={handleHint}
          style={styles.hintButton}
        />
        <Animated.View style={[styles.resetWrap, { transform: [{ scale: resetGlow }] }]}>
          <NeonButton label="SIFIRLA" variant={phase === 'lost' ? 'primary' : 'secondary'} onPress={handleReset} />
        </Animated.View>
      </View>

      {phase === 'won' ? (
        <Animated.View
          style={[
            styles.overlay,
            { paddingBottom: insets.bottom + 20, opacity: overlayAnim, transform: [{ translateY: overlayTranslate }] },
          ]}
        >
          <Text style={styles.overlayKicker}>{isLastLevel ? 'TÜM AĞ AYDINLANDI' : 'SİNAPS TAMAMLANDI'}</Text>
          <Text style={styles.overlayTitle}>{level.title}</Text>
          <Text style={styles.overlayStats}>
            {tapsUsedRef.current} tetik  ·  en uzun zincir {bestComboRef.current}
          </Text>
          <View style={styles.overlayButtons}>
            <NeonButton label="TEKRAR" variant="secondary" compact onPress={handleReset} style={styles.overlayButton} />
            {isLastLevel ? (
              <NeonButton label="ANA MENÜ" compact onPress={onHome} style={styles.overlayButton} />
            ) : (
              <NeonButton label="SONRAKİ" compact onPress={onNextLevel} style={styles.overlayButton} />
            )}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
  },
  backButton: {
    paddingVertical: 8,
    paddingRight: 12,
  },
  backText: {
    color: COLORS.roseGold,
    fontFamily: FONTS.label,
    fontWeight: '600',
    fontSize: 13,
    letterSpacing: 2,
  },
  levelCounter: {
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 13,
    letterSpacing: 2,
  },
  header: {
    marginTop: 6,
    alignItems: 'center',
  },
  title: {
    color: COLORS.text,
    fontFamily: FONTS.display,
    fontWeight: FONTS.displayWeight,
    fontSize: 26,
    letterSpacing: 5,
    textAlign: 'center',
  },
  hint: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 8,
    minHeight: 40,
  },
  tapRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 30,
  },
  tapLabel: {
    color: COLORS.textFaint,
    fontFamily: FONTS.label,
    fontSize: 11,
    letterSpacing: 3,
    marginRight: 10,
  },
  tapPip: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginHorizontal: 4,
    borderWidth: 1.5,
  },
  tapPipOn: {
    backgroundColor: COLORS.neonRose,
    borderColor: '#FF8DB8',
    shadowColor: COLORS.neonRose,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  tapPipOff: {
    backgroundColor: 'transparent',
    borderColor: COLORS.gridDot,
  },
  comboBadge: {
    position: 'absolute',
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 62, 138, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.neonRose,
  },
  comboText: {
    color: COLORS.neonRose,
    fontFamily: FONTS.label,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 2,
  },
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  boardAreaBleed: {
    marginHorizontal: -10,
  },
  boardFrame: {
    padding: 7,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.gridLine,
    backgroundColor: COLORS.surface,
    shadowColor: COLORS.neonRose,
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  status: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontFamily: FONTS.body,
    fontSize: 14,
    marginVertical: 12,
  },
  statusLost: {
    color: COLORS.coral,
  },
  bottom: {
    flexDirection: 'row',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
  },
  hintButton: {
    width: 120,
    marginRight: 12,
  },
  resetWrap: {
    flex: 1,
  },
  statusNotice: {
    color: COLORS.roseGold,
  },
  floatCombo: {
    position: 'absolute',
    left: 0,
    textAlign: 'center',
    color: COLORS.projectileCore,
    fontFamily: FONTS.display,
    fontWeight: FONTS.displayWeight,
    fontSize: 64,
    textShadowColor: COLORS.neonRose,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 26,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: COLORS.surfaceRaised,
    borderTopWidth: 1,
    borderColor: COLORS.neonRoseDim,
    alignItems: 'center',
    shadowColor: COLORS.neonRose,
    shadowOpacity: 0.35,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  overlayKicker: {
    color: COLORS.neonRose,
    fontFamily: FONTS.label,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 4,
  },
  overlayTitle: {
    marginTop: 8,
    color: COLORS.text,
    fontFamily: FONTS.display,
    fontWeight: FONTS.displayWeight,
    fontSize: 28,
    letterSpacing: 2,
  },
  overlayStats: {
    marginTop: 6,
    color: COLORS.textMuted,
    fontFamily: FONTS.body,
    fontSize: 14,
  },
  overlayButtons: {
    marginTop: 20,
    flexDirection: 'row',
    width: '100%',
    maxWidth: 380,
    justifyContent: 'space-between',
  },
  overlayButton: {
    flex: 1,
    marginHorizontal: 6,
  },
});
