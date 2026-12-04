import { memo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { COLORS, FONTS } from '../theme';

type Variant = 'primary' | 'secondary' | 'ghost';

interface NeonButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

function NeonButtonBase({ label, onPress, variant = 'primary', disabled = false, style, compact = false }: NeonButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (value: number) =>
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40, bounciness: 6 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, disabled && styles.disabled, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animateTo(0.95)}
        onPressOut={() => animateTo(1)}
        hitSlop={6}
        style={[styles.base, compact && styles.compact, styles[variant]]}
      >
        <Text style={[styles.label, compact && styles.compactLabel, variant === 'primary' ? styles.primaryLabel : styles.secondaryLabel]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export const NeonButton = memo(NeonButtonBase);

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    paddingHorizontal: 28,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  compact: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
  },
  primary: {
    backgroundColor: COLORS.neonRose,
    borderColor: '#FF7BAE',
    shadowColor: COLORS.neonRose,
    shadowOpacity: 0.7,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  secondary: {
    backgroundColor: 'rgba(244, 162, 158, 0.06)',
    borderColor: COLORS.roseGold,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: COLORS.gridDot,
  },
  label: {
    fontFamily: FONTS.label,
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 3,
  },
  compactLabel: {
    fontSize: 13,
    letterSpacing: 2,
  },
  primaryLabel: {
    color: COLORS.background,
  },
  secondaryLabel: {
    color: COLORS.roseGold,
  },
  disabled: {
    opacity: 0.4,
  },
});
