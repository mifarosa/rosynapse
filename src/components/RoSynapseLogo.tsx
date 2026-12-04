import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { COLORS, FONTS } from '../theme';
import { Glow } from './Glow';

const LETTERS = ['R', 'O', 'S', 'Y', 'N', 'A', 'P', 'S', 'E'];
/** The "S" joining "Ro" and "Synapse" carries the glowing synapse effect. */
const SYNAPSE_INDEX = 2;

interface LogoProps {
  fontSize: number;
  /** Plays the letter-by-letter intro when true. */
  intro?: boolean;
  onIntroDone?: () => void;
}

function RoSynapseLogoBase({ fontSize, intro = false, onIntroDone }: LogoProps) {
  const letterAnims = useRef(LETTERS.map(() => new Animated.Value(intro ? 0 : 1))).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const spark = useRef(new Animated.Value(0)).current;
  const ignite = useRef(new Animated.Value(intro ? 0 : 1)).current;
  const letterSpacing = fontSize * 0.28;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const sparkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(spark, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.delay(1700),
        Animated.timing(spark, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    pulseLoop.start();
    sparkLoop.start();

    let introAnim: Animated.CompositeAnimation | null = null;
    if (intro) {
      introAnim = Animated.sequence([
        Animated.stagger(
          85,
          letterAnims.map((value) =>
            Animated.timing(value, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ),
        ),
        Animated.timing(ignite, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
      ]);
      introAnim.start(({ finished }) => {
        if (finished) {
          onIntroDone?.();
        }
      });
    }
    return () => {
      pulseLoop.stop();
      sparkLoop.stop();
      introAnim?.stop();
    };
    // Animations are created once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const textStyle = useMemo(
    () => ({
      fontSize,
      letterSpacing,
      fontFamily: FONTS.display,
      fontWeight: FONTS.displayWeight,
      lineHeight: fontSize * 1.25,
    }),
    [fontSize, letterSpacing],
  );

  const glowSize = fontSize * 3.2;
  const sparkTravel = fontSize * 1.1;

  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="RoSynapse">
      {LETTERS.map((letter, index) => {
        const anim = letterAnims[index];
        const letterTransform = [
          { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [fontSize * 0.45, 0] }) },
        ];
        // The last letter must not carry trailing spacing, so the word stays centred.
        const spacingStyle = index === LETTERS.length - 1 ? { letterSpacing: 0 } : null;

        if (index !== SYNAPSE_INDEX) {
          return (
            <Animated.Text
              key={index}
              style={[styles.letter, textStyle, spacingStyle, { opacity: anim, transform: letterTransform }]}
            >
              {letter}
            </Animated.Text>
          );
        }

        const glowOpacity = Animated.multiply(
          ignite,
          pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
        );
        const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.12] });
        const sparkOpacity = Animated.multiply(
          ignite,
          spark.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 0.6, 0] }),
        );
        const sparkLeft = spark.interpolate({ inputRange: [0, 1], outputRange: [0, -sparkTravel] });
        const sparkRight = spark.interpolate({ inputRange: [0, 1], outputRange: [0, sparkTravel] });
        const sparkUp = spark.interpolate({ inputRange: [0, 1], outputRange: [0, -fontSize * 0.55] });

        return (
          <Animated.View key={index} style={[styles.synapseWrap, { opacity: anim, transform: letterTransform }]}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.centered,
                { width: glowSize, height: glowSize, marginLeft: -glowSize / 2 - letterSpacing / 2, marginTop: -glowSize / 2 },
                { opacity: glowOpacity, transform: [{ scale: glowScale }] },
              ]}
            >
              <Glow size={glowSize} color={COLORS.neonRose} intensity={0.55} />
            </Animated.View>
            {[sparkLeft, sparkRight].map((translateX, i) => (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={[
                  styles.spark,
                  { marginLeft: -3 - letterSpacing / 2 },
                  { opacity: sparkOpacity, transform: [{ translateX }, { translateY: sparkUp }] },
                ]}
              />
            ))}
            <Text style={[styles.letter, textStyle, styles.synapseLetter]}>{letter}</Text>
            <Animated.Text
              style={[
                styles.letter,
                textStyle,
                styles.synapseLetter,
                styles.overlay,
                styles.synapseGlowText,
                { opacity: glowOpacity },
              ]}
            >
              {letter}
            </Animated.Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

export const RoSynapseLogo = memo(RoSynapseLogoBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: COLORS.roseGold,
    includeFontPadding: false,
  },
  synapseWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    position: 'absolute',
    left: '50%',
    top: '50%',
  },
  synapseLetter: {
    color: COLORS.neonRose,
    textShadowColor: COLORS.neonRose,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  synapseGlowText: {
    color: '#FFD3E3',
    textShadowRadius: 18,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  spark: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 6,
    height: 6,
    marginTop: -3,
    borderRadius: 3,
    backgroundColor: COLORS.projectileCore,
    shadowColor: COLORS.neonRose,
    shadowOpacity: 1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
});
