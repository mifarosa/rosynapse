import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initAds, onLevelCleared, showInterstitialIfDue } from './src/ads';
import { Backdrop } from './src/components/Backdrop';
import { LEVEL_COUNT } from './src/data/levels';
import { GameScreen } from './src/screens/GameScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LevelSelectScreen } from './src/screens/LevelSelectScreen';
import { COLORS } from './src/theme';
import { MAX_STAGE_WIDTH } from './src/utils/layout';
import type { ProgressData, ScreenName, SettingsData } from './src/types';
import { selectionHaptic, setHapticsEnabled } from './src/utils/haptics';
import { initSound, playEffect, setSoundEnabled } from './src/utils/sound';
import {
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  isLevelCompleted,
  loadProgress,
  loadSettings,
  nextLevelIndex,
  recordCompletion,
  saveProgress,
  saveSettings,
} from './src/utils/storage';

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('home');
  const [levelIndex, setLevelIndex] = useState(0);
  const [progress, setProgress] = useState<ProgressData>(DEFAULT_PROGRESS);
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [introPending, setIntroPending] = useState(true);
  const fade = useRef(new Animated.Value(1)).current;

  // Load saved data and synthesise sounds in the background.
  useEffect(() => {
    let alive = true;
    Promise.all([loadProgress(), loadSettings()]).then(([savedProgress, savedSettings]) => {
      if (!alive) {
        return;
      }
      setProgress(savedProgress);
      setSettings(savedSettings);
      setSoundEnabled(savedSettings.sound);
      setHapticsEnabled(savedSettings.haptics);
    });
    initSound().catch((error) => console.warn('[sound] init failed', error));
    // Consent + ad SDK start after the first frame so the intro is never blocked.
    const adsTimer = setTimeout(() => {
      initAds().catch((error) => console.warn('[ads] init failed', error));
    }, 1500);
    return () => {
      clearTimeout(adsTimer);
      alive = false;
    };
  }, []);

  const navigate = useCallback(
    (next: ScreenName, nextLevel?: number) => {
      Animated.timing(fade, { toValue: 0, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
        if (nextLevel !== undefined) {
          setLevelIndex(nextLevel);
        }
        setScreen(next);
        Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      });
    },
    [fade],
  );

  // Android hardware back: game -> levels -> home -> exit.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'game') {
        navigate('levels');
        return true;
      }
      if (screen === 'levels') {
        navigate('home');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [navigate, screen]);

  const updateSettings = useCallback((patch: Partial<SettingsData>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      setSoundEnabled(next.sound);
      setHapticsEnabled(next.haptics);
      saveSettings(next);
      return next;
    });
    selectionHaptic();
    playEffect('click');
  }, []);

  const handleComplete = useCallback((levelId: number, tapsUsed: number, combo: number) => {
    setProgress((current) => {
      const next = recordCompletion(current, levelId, tapsUsed, combo);
      saveProgress(next);
      return next;
    });
    onLevelCleared(levelId);
  }, []);

  const completedCount = Object.keys(progress.completed).filter((key) => isLevelCompleted(progress, Number(key))).length;
  const continueIndex = nextLevelIndex(progress, LEVEL_COUNT);
  const allCompleted = completedCount >= LEVEL_COUNT;

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        <Backdrop />
        <Animated.View style={[styles.screen, { opacity: fade }]}>
          {screen === 'home' ? (
            <HomeScreen
              playIntro={introPending}
              onIntroDone={() => setIntroPending(false)}
              completedCount={completedCount}
              levelCount={LEVEL_COUNT}
              nextLevelNumber={continueIndex + 1}
              settings={settings}
              onPlay={() => {
                playEffect('click');
                navigate('game', allCompleted ? 0 : continueIndex);
              }}
              onLevels={() => {
                playEffect('click');
                navigate('levels');
              }}
              onToggleSound={() => updateSettings({ sound: !settings.sound })}
              onToggleHaptics={() => updateSettings({ haptics: !settings.haptics })}
            />
          ) : null}
          {screen === 'levels' ? (
            <LevelSelectScreen
              progress={progress}
              onBack={() => {
                playEffect('click');
                navigate('home');
              }}
              onSelect={(index) => {
                playEffect('click');
                selectionHaptic();
                navigate('game', index);
              }}
            />
          ) : null}
          {screen === 'game' ? (
            <GameScreen
              key={levelIndex}
              levelIndex={levelIndex}
              onBack={() => {
                playEffect('click');
                navigate('levels');
              }}
              onHome={() => {
                playEffect('click');
                navigate('home');
              }}
              onNextLevel={() => {
                playEffect('click');
                const next = Math.min(LEVEL_COUNT - 1, levelIndex + 1);
                // Interstitials only appear at this natural break, never mid-level.
                showInterstitialIfDue().finally(() => navigate('game', next));
              }}
              onComplete={handleComplete}
            />
          ) : null}
        </Animated.View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_STAGE_WIDTH,
    alignSelf: 'center',
  },
});
