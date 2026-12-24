import { memo, useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBanner } from '../ads';
import { RoSynapseLogo } from '../components/RoSynapseLogo';
import { CHAPTERS, LEVELS } from '../data/levels';
import { useStageSize } from '../utils/layout';
import { COLORS, FONTS } from '../theme';
import type { LevelDef, ProgressData } from '../types';
import { isLevelCompleted, isLevelUnlocked } from '../utils/storage';

interface LevelSelectScreenProps {
  progress: ProgressData;
  onSelect: (index: number) => void;
  onBack: () => void;
}

const COLUMNS = 3;
const GAP = 14;

interface TileProps {
  level: LevelDef;
  index: number;
  size: number;
  unlocked: boolean;
  completed: boolean;
  onSelect: (index: number) => void;
}

function LockIcon() {
  return (
    <View style={styles.lock}>
      <View style={styles.lockShackle} />
      <View style={styles.lockBody} />
    </View>
  );
}

function LevelTileBase({ level, index, size, unlocked, completed, onSelect }: TileProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (value: number) => Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Bölüm ${level.id}: ${level.title}${unlocked ? '' : ', kilitli'}`}
        accessibilityState={{ disabled: !unlocked }}
        disabled={!unlocked}
        onPress={() => onSelect(index)}
        onPressIn={() => spring(0.94)}
        onPressOut={() => spring(1)}
        style={[
          styles.tile,
          { width: size, height: size * 1.12 },
          completed ? styles.tileDone : unlocked ? styles.tileOpen : styles.tileLocked,
        ]}
      >
        {unlocked ? (
          <Text style={[styles.tileNumber, completed && styles.tileNumberDone]}>{String(level.id).padStart(2, '0')}</Text>
        ) : (
          <LockIcon />
        )}
        <Text numberOfLines={2} style={[styles.tileTitle, !unlocked && styles.tileTitleLocked]}>
          {level.title}
        </Text>
        <View style={styles.tileFooter}>
          {Array.from({ length: level.taps }, (_, i) => (
            <View key={i} style={[styles.tilePip, completed && styles.tilePipDone]} />
          ))}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const LevelTile = memo(LevelTileBase);

export function LevelSelectScreen({ progress, onSelect, onBack }: LevelSelectScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useStageSize();
  const contentWidth = Math.min(width, 520) - 40;
  const tileSize = Math.floor((contentWidth - GAP * (COLUMNS - 1)) / COLUMNS);
  const completed = LEVELS.filter((level) => isLevelCompleted(progress, level.id)).length;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Ana menüye dön" onPress={onBack} hitSlop={12} style={styles.backButton}>
          <Text style={styles.backText}>‹  MENÜ</Text>
        </Pressable>
        <Text style={styles.counter}>
          {completed} / {LEVELS.length}
        </Text>
      </View>

      <View style={styles.logo}>
        <RoSynapseLogo fontSize={Math.min(26, Math.floor((width - 40) / 13))} />
        <Text style={styles.subtitle}>BÖLÜM SEÇ</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ width: contentWidth, paddingBottom: 24 }}>
        {CHAPTERS.map((chapter, chapterIndex) => {
          const levels = LEVELS.filter((level) => level.id >= chapter.from && level.id <= chapter.to);
          const done = levels.filter((level) => isLevelCompleted(progress, level.id)).length;
          const open = isLevelUnlocked(progress, chapter.from);
          return (
            <View key={chapter.title} style={styles.chapter}>
              <View style={styles.chapterHeader}>
                <Text style={[styles.chapterIndex, !open && styles.chapterLocked]}>{String(chapterIndex + 1).padStart(2, '0')}</Text>
                <View style={styles.chapterText}>
                  <Text style={[styles.chapterTitle, !open && styles.chapterLocked]}>{chapter.title}</Text>
                  <Text style={styles.chapterSubtitle}>{chapter.subtitle}</Text>
                </View>
                <Text style={styles.chapterCount}>
                  {done}/{levels.length}
                </Text>
              </View>
              <View style={styles.grid}>
                {levels.map((level, i) => (
                  <View key={level.id} style={{ marginRight: i % COLUMNS === COLUMNS - 1 ? 0 : GAP, marginBottom: GAP }}>
                    <LevelTile
                      level={level}
                      index={level.id - 1}
                      size={tileSize}
                      unlocked={isLevelUnlocked(progress, level.id)}
                      completed={isLevelCompleted(progress, level.id)}
                      onSelect={onSelect}
                    />
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom }}>
        <AdBanner />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    paddingHorizontal: 16,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  counter: {
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 13,
    letterSpacing: 2,
  },
  logo: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 22,
  },
  subtitle: {
    marginTop: 10,
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 12,
    letterSpacing: 5,
  },
  scroll: {
    flex: 1,
  },
  chapter: {
    marginBottom: 10,
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gridLine,
  },
  chapterIndex: {
    color: COLORS.neonRose,
    fontFamily: FONTS.display,
    fontWeight: FONTS.displayWeight,
    fontSize: 26,
    width: 44,
  },
  chapterText: {
    flex: 1,
  },
  chapterTitle: {
    color: COLORS.text,
    fontFamily: FONTS.label,
    fontWeight: '600',
    fontSize: 15,
    letterSpacing: 1,
  },
  chapterSubtitle: {
    color: COLORS.textFaint,
    fontFamily: FONTS.body,
    fontSize: 12,
    marginTop: 2,
  },
  chapterCount: {
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 12,
    letterSpacing: 1,
  },
  chapterLocked: {
    color: COLORS.textFaint,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 12,
    justifyContent: 'space-between',
  },
  tileOpen: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.neonRose,
    shadowColor: COLORS.neonRose,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  tileDone: {
    backgroundColor: 'rgba(255, 62, 138, 0.10)',
    borderColor: COLORS.roseGold,
  },
  tileLocked: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.gridLine,
  },
  tileNumber: {
    color: COLORS.neonRose,
    fontFamily: FONTS.display,
    fontWeight: FONTS.displayWeight,
    fontSize: 30,
    letterSpacing: 1,
  },
  tileNumberDone: {
    color: COLORS.roseGold,
  },
  tileTitle: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 15,
  },
  tileTitleLocked: {
    color: COLORS.textFaint,
  },
  tileFooter: {
    flexDirection: 'row',
  },
  tilePip: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 5,
    backgroundColor: COLORS.neonRoseDim,
  },
  tilePipDone: {
    backgroundColor: COLORS.roseGold,
  },
  lock: {
    width: 22,
    height: 30,
    alignItems: 'center',
    marginTop: 4,
  },
  lockShackle: {
    width: 14,
    height: 12,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: COLORS.textFaint,
  },
  lockBody: {
    width: 22,
    height: 16,
    borderRadius: 4,
    backgroundColor: COLORS.textFaint,
  },
});
