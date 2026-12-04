import { memo, useId } from 'react';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

interface GlowProps {
  size: number;
  color: string;
  /** Opacity at the centre of the glow. */
  intensity?: number;
}

/** Soft radial neon glow drawn with an SVG radial gradient. */
function GlowBase({ size, color, intensity = 0.8 }: GlowProps) {
  const gradientId = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const r = size / 2;
  return (
    <Svg width={size} height={size} pointerEvents="none">
      <Defs>
        <RadialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={intensity} />
          <Stop offset="0.35" stopColor={color} stopOpacity={intensity * 0.45} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={r} cy={r} r={r} fill={`url(#${gradientId})`} />
    </Svg>
  );
}

export const Glow = memo(GlowBase);
