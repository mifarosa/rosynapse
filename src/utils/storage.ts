/**
 * Persistence for level progress and settings via AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { LevelProgress, ProgressData, SettingsData } from '../types';

const PROGRESS_KEY = 'rosynapse.progress.v1';
const SETTINGS_KEY = 'rosynapse.settings.v1';

export const DEFAULT_PROGRESS: ProgressData = { version: 1, completed: {} };
export const DEFAULT_SETTINGS: SettingsData = { sound: true, haptics: true };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeProgress(raw: unknown): ProgressData {
  if (!isRecord(raw) || !isRecord(raw.completed)) {
    return DEFAULT_PROGRESS;
  }
  const completed: Record<string, LevelProgress> = {};
  for (const [key, value] of Object.entries(raw.completed)) {
    if (isRecord(value) && typeof value.bestTaps === 'number') {
      completed[key] = {
        bestTaps: value.bestTaps,
        bestCombo: typeof value.bestCombo === 'number' ? value.bestCombo : 0,
      };
    }
  }
  return { version: 1, completed };
}

export async function loadProgress(): Promise<ProgressData> {
  try {
    const json = await AsyncStorage.getItem(PROGRESS_KEY);
    return json ? sanitizeProgress(JSON.parse(json)) : DEFAULT_PROGRESS;
  } catch (error) {
    console.warn('[storage] failed to load progress', error);
    return DEFAULT_PROGRESS;
  }
}

export async function saveProgress(progress: ProgressData): Promise<void> {
  try {
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('[storage] failed to save progress', error);
  }
}

/** Returns a new progress object with the result merged in (best values kept). */
export function recordCompletion(
  progress: ProgressData,
  levelId: number,
  tapsUsed: number,
  combo: number,
): ProgressData {
  const key = String(levelId);
  const previous = progress.completed[key];
  const entry: LevelProgress = previous
    ? { bestTaps: Math.min(previous.bestTaps, tapsUsed), bestCombo: Math.max(previous.bestCombo, combo) }
    : { bestTaps: tapsUsed, bestCombo: combo };
  return { version: 1, completed: { ...progress.completed, [key]: entry } };
}

export function isLevelCompleted(progress: ProgressData, levelId: number): boolean {
  return progress.completed[String(levelId)] !== undefined;
}

/** A level is unlocked when it is the first one or the previous level is completed. */
export function isLevelUnlocked(progress: ProgressData, levelId: number): boolean {
  return levelId <= 1 || isLevelCompleted(progress, levelId - 1) || isLevelCompleted(progress, levelId);
}

/** Index (0-based) of the first unlocked but unfinished level, or the last level. */
export function nextLevelIndex(progress: ProgressData, levelCount: number): number {
  for (let id = 1; id <= levelCount; id += 1) {
    if (!isLevelCompleted(progress, id)) {
      return id - 1;
    }
  }
  return levelCount - 1;
}

export async function loadSettings(): Promise<SettingsData> {
  try {
    const json = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!json) {
      return DEFAULT_SETTINGS;
    }
    const raw: unknown = JSON.parse(json);
    if (!isRecord(raw)) {
      return DEFAULT_SETTINGS;
    }
    return {
      sound: typeof raw.sound === 'boolean' ? raw.sound : DEFAULT_SETTINGS.sound,
      haptics: typeof raw.haptics === 'boolean' ? raw.haptics : DEFAULT_SETTINGS.haptics,
    };
  } catch (error) {
    console.warn('[storage] failed to load settings', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: SettingsData): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('[storage] failed to save settings', error);
  }
}
