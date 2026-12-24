import { Platform } from 'react-native';

/** RoSynapse palette: obsidian night with neon rose, rose-gold and warm coral. */
export const COLORS = {
  background: '#0B090C',
  surface: '#151016',
  surfaceRaised: '#1D1520',
  gridLine: '#241A22',
  gridDot: '#3A2733',
  neonRose: '#FF3E8A',
  neonRoseDim: '#8F2352',
  roseGold: '#F4A29E',
  roseGoldDim: '#9C6A67',
  coral: '#FF6B6B',
  coralDim: '#8E3A3A',
  /** Cool lilac accent reserved for prisms so they read apart from the warm synapses. */
  prism: '#C9A3FF',
  prismDim: '#5E4A80',
  text: '#FCEBEE',
  textMuted: '#A88E95',
  textFaint: '#6B5560',
  projectileCore: '#FFF1EC',
  success: '#FFB3C8',
} as const;

/** System font families only: no external fonts are bundled. */
export const FONTS = {
  display: Platform.select({ ios: 'System', android: 'sans-serif-thin', default: 'System' }),
  displayWeight: Platform.select({ ios: '200', default: '300' }) as '200' | '300',
  body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
  label: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'System' }),
};

/** Duration of one chain reaction wave (ms). */
export const WAVE_MS = 220;
/** Travel time of an energy projectile within one wave (ms). */
export const BEAM_TRAVEL_MS = 190;
