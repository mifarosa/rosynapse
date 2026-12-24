import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdBanner } from '../ads';
import { RoSynapseLogo } from '../components/RoSynapseLogo';
import { LEVELS } from '../data/levels';
import { COLORS, FONTS } from '../theme';
import type { LevelDef, ProgressData } from '../types';
import { useStageSize } from '../utils/layout';
import { buildListItems, clampStartIndex, computeOffsets, itemIndexOfLevel, type ListItem } from '../utils/levelList';
import { isLevelCompleted, isLevelUnlocked, nextLevelIndex } from '../utils/storage';

interface LevelSelectScreenProps {
  progress: ProgressData;
  onSelect: (index: number) => void;
  onBack: () => void;
}

const COLUMNS = 3;
const GAP = 14;
const HEADER_HEIGHT = 56;
/** Empty space below the last row of the list. */
const LIST_BOTTOM_PADDING = 24;

interface TileProps {
  level: LevelDef;
  index: number;
  /** Tile width. */
  size: number;
  /** Tile height. */
  height: number;
  /** Full-width chapter finale tile with a horizontal layout. */
  wide?: boolean;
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

function LevelTileBase({ level, index, size, height, wide = false, unlocked, completed, onSelect }: TileProps) {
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
          { width: size, height },
          wide && styles.tileWide,
          completed ? styles.tileDone : unlocked ? styles.tileOpen : styles.tileLocked,
        ]}
      >
        {unlocked ? (
          <Text style={[styles.tileNumber, completed && styles.tileNumberDone]}>{String(level.id).padStart(2, '0')}</Text>
        ) : (
          <LockIcon />
        )}
        <Text numberOfLines={2} style={[styles.tileTitle, wide && styles.tileTitleWide, !unlocked && styles.tileTitleLocked]}>
          {wide ? `FİNAL · ${level.title}` : level.title}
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
  const tileHeight = Math.round(tileSize * 1.12);
  const wideHeight = Math.round(tileSize * 0.62);
  const completed = LEVELS.filter((level) => isLevelCompleted(progress, level.id)).length;

  const items = useMemo(() => buildListItems(LEVELS.length, COLUMNS), []);
  const offsets = useMemo(
    () => computeOffsets(items, { header: HEADER_HEIGHT, row: tileHeight + GAP, wide: wideHeight + GAP }),
    [items, tileHeight, wideHeight],
  );
  // Open the list at the row of the level the player should play next.
  const desiredItem = useMemo(
    () => Math.max(0, itemIndexOfLevel(items, nextLevelIndex(progress, LEVELS.length)) - 1),
    // Only evaluated when the screen opens; later progress changes must not move the list.
    [items],
  );
  // The list is mounted once its height is known, so the start row can be clamped to a
  // reachable scroll position (otherwise the last chapters open with a blank gap on top).
  const [listHeight, setListHeight] = useState(0);
  const startItem = useMemo(
    () => (listHeight > 0 ? clampStartIndex(offsets, desiredItem, listHeight, LIST_BOTTOM_PADDING) : 0),
    // Frozen at the first measurement; a later banner must not re-open the list elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [listHeight > 0, offsets, desiredItem],
  );

  const getItemLayout = useCallback(
    (_data: ArrayLike<ListItem> | null | undefined, index: number) => ({
      length: offsets[index + 1] - offsets[index],
      offset: offsets[index],
      index,
    }),
    [offsets],
  );

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.kind === 'header') {
        const total = item.lastIndex - item.firstIndex + 1;
        let done = 0;
        for (let i = item.firstIndex; i <= item.lastIndex; i += 1) {
          if (isLevelCompleted(progress, LEVELS[i].id)) {
            done += 1;
          }
        }
        const open = isLevelUnlocked(progress, LEVELS[item.firstIndex].id);
        return (
          <View style={styles.chapterHeader}>
            <View>
              <Text style={[styles.chapterKicker, !open && styles.chapterLocked]}>BÖLÜM {item.chapter + 1}</Text>
              <Text style={[styles.chapterName, !open && styles.chapterLocked]}>{item.name.toLocaleUpperCase('tr-TR')}</Text>
            </View>
            <Text style={[styles.chapterCount, done === total && styles.chapterCountDone]}>
              {done} / {total}
            </Text>
          </View>
        );
      }
      return (
        <View style={styles.row}>
          {item.indices.map((index, position) => {
            const level = LEVELS[index];
            return (
              <View key={level.id} style={{ marginRight: position === item.indices.length - 1 ? 0 : GAP }}>
                <LevelTile
                  level={level}
                  index={index}
                  size={item.wide ? contentWidth : tileSize}
                  height={item.wide ? wideHeight : tileHeight}
                  wide={item.wide}
                  unlocked={isLevelUnlocked(progress, level.id)}
                  completed={isLevelCompleted(progress, level.id)}
                  onSelect={onSelect}
                />
              </View>
            );
          })}
        </View>
      );
    },
    [contentWidth, onSelect, progress, tileHeight, tileSize, wideHeight],
  );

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

      <View
        style={styles.scroll}
        onLayout={(event) => {
          const height = event.nativeEvent.layout.height;
          setListHeight((current) => (current > 0 ? current : height));
        }}
      >
        {listHeight > 0 ? (
          <FlatList
            data={items}
            extraData={progress}
            keyExtractor={(item) => item.key}
            renderItem={renderItem}
            getItemLayout={getItemLayout}
            initialScrollIndex={startItem}
            initialNumToRender={14}
            windowSize={9}
            maxToRenderPerBatch={10}
            removeClippedSubviews
            showsVerticalScrollIndicator={false}
            style={[styles.scroll, { width: contentWidth }]}
            contentContainerStyle={{ paddingBottom: LIST_BOTTOM_PADDING }}
          />
        ) : null}
      </View>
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
  row: {
    flexDirection: 'row',
    marginBottom: GAP,
  },
  chapterHeader: {
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingBottom: 10,
    paddingHorizontal: 4,
  },
  chapterKicker: {
    color: COLORS.neonRose,
    fontFamily: FONTS.label,
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 3,
  },
  chapterName: {
    marginTop: 2,
    color: COLORS.text,
    fontFamily: FONTS.display,
    fontWeight: FONTS.displayWeight,
    fontSize: 20,
    letterSpacing: 4,
  },
  chapterLocked: {
    color: COLORS.textFaint,
  },
  chapterCount: {
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 12,
    letterSpacing: 2,
  },
  chapterCountDone: {
    color: COLORS.roseGold,
  },
  tile: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 12,
    justifyContent: 'space-between',
  },
  tileWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 8,
  },
  tileTitleWide: {
    flex: 1,
    marginHorizontal: 14,
    fontSize: 13,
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
