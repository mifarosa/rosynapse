/**
 * Haptic feedback helpers built on expo-haptics.
 * Chain explosions ramp from a soft tick to a heavy thump as the combo grows.
 */
import * as Haptics from 'expo-haptics';

let enabled = true;

const COMBO_STYLES: Haptics.ImpactFeedbackStyle[] = [
  Haptics.ImpactFeedbackStyle.Soft,
  Haptics.ImpactFeedbackStyle.Light,
  Haptics.ImpactFeedbackStyle.Light,
  Haptics.ImpactFeedbackStyle.Medium,
  Haptics.ImpactFeedbackStyle.Medium,
  Haptics.ImpactFeedbackStyle.Rigid,
  Haptics.ImpactFeedbackStyle.Heavy,
];

const ignore = () => undefined;

export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

/** Impact for the n-th wave of a chain (0-based); intensity grows with n. */
export function comboHaptic(step: number) {
  if (!enabled) {
    return;
  }
  const style = COMBO_STYLES[Math.min(step, COMBO_STYLES.length - 1)];
  Haptics.impactAsync(style).catch(ignore);
}

export function tapHaptic() {
  if (enabled) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore);
  }
}

export function selectionHaptic() {
  if (enabled) {
    Haptics.selectionAsync().catch(ignore);
  }
}

export function successHaptic() {
  if (enabled) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
  }
}

export function failHaptic() {
  if (enabled) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore);
  }
}

export function warningHaptic() {
  if (enabled) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore);
  }
}
