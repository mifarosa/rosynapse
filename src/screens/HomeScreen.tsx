import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { canShowPrivacyOptions, showPrivacyOptions, useAdsReady } from '../ads';
import { NeonButton } from '../components/NeonButton';
import { RoSynapseLogo } from '../components/RoSynapseLogo';
import { useStageSize } from '../utils/layout';
import { COLORS, FONTS } from '../theme';
import type { SettingsData } from '../types';

interface HomeScreenProps {
  /** Plays the full logo intro (only on first launch of the session). */
  playIntro: boolean;
  onIntroDone: () => void;
  completedCount: number;
  levelCount: number;
  nextLevelNumber: number;
  settings: SettingsData;
  onPlay: () => void;
  onLevels: () => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
}

const RULES: { title: string; text: string }[] = [
  { title: 'Yönlü Sinaps', text: 'Dokunduğunda ya da bir ışın çarptığında patlar ve oklarının yönüne enerji ışını yollar. Tek, çift ve dört yönlü türleri vardır.' },
  { title: 'Dönen Sinaps', text: 'Kesik halkalı mercan sinaps. İlk ışın onu 90° saat yönünde döndürür, ikinci ışın patlatır. Doğrudan dokunursan o anki yönüyle patlar.' },
  { title: 'Ayna', text: 'Işını 90° saptırır. Patlatılması gerekmez; tahta temizlenince kendiliğinden parçalanır.' },
  { title: 'Prizma', text: 'Lila elmas. Işını ikiye böler: iki parça, gelen ışına dik iki yönde yola devam eder. Aynı ışının iki kolu bir dönen sinapsa çarparsa onu tek dalgada hem döndürür hem patlatır. Patlatılması gerekmez.' },
  { title: 'Kazanmak', text: 'Sınırlı tetikleme hakkınla tahtadaki tüm sinapsları patlat. Patlayan hücreler boşalır ve ışınlar artık oradan geçer.' },
];

export function HomeScreen({
  playIntro,
  onIntroDone,
  completedCount,
  levelCount,
  nextLevelNumber,
  settings,
  onPlay,
  onLevels,
  onToggleSound,
  onToggleHaptics,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useStageSize();
  const [rulesOpen, setRulesOpen] = useState(false);
  const adsReady = useAdsReady();
  const menuAnim = useRef(new Animated.Value(playIntro ? 0 : 1)).current;
  const fontSize = Math.min(46, Math.floor((width - 40) / 10.6));

  useEffect(() => {
    if (!playIntro) {
      return;
    }
    const anim = Animated.sequence([
      Animated.delay(1250),
      Animated.timing(menuAnim, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [menuAnim, playIntro]);

  const menuStyle = {
    opacity: menuAnim,
    transform: [{ translateY: menuAnim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  };
  const allDone = completedCount >= levelCount;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.hero}>
        <RoSynapseLogo fontSize={fontSize} intro={playIntro} onIntroDone={onIntroDone} />
        <Animated.Text style={[styles.tagline, menuStyle]}>TEK DOKUNUŞ · SONSUZ ZİNCİR</Animated.Text>
      </View>

      <Animated.View style={[styles.menu, menuStyle]}>
        <NeonButton label={allDone ? 'YENİDEN OYNA' : completedCount > 0 ? `DEVAM · BÖLÜM ${nextLevelNumber}` : 'OYNA'} onPress={onPlay} style={styles.menuButton} />
        <NeonButton label="BÖLÜMLER" variant="secondary" onPress={onLevels} style={styles.menuButton} />
        <NeonButton label="NASIL OYNANIR" variant="ghost" onPress={() => setRulesOpen(true)} style={styles.menuButton} />

        <View style={styles.progressRow}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${(completedCount / Math.max(1, levelCount)) * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {completedCount} / {levelCount} sinaps ağı
          </Text>
        </View>

        <View style={styles.toggles}>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: settings.sound }} onPress={onToggleSound} hitSlop={8} style={styles.toggle}>
            <View style={[styles.toggleDot, settings.sound && styles.toggleDotOn]} />
            <Text style={styles.toggleText}>SES {settings.sound ? 'AÇIK' : 'KAPALI'}</Text>
          </Pressable>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: settings.haptics }} onPress={onToggleHaptics} hitSlop={8} style={styles.toggle}>
            <View style={[styles.toggleDot, settings.haptics && styles.toggleDotOn]} />
            <Text style={styles.toggleText}>TİTREŞİM {settings.haptics ? 'AÇIK' : 'KAPALI'}</Text>
          </Pressable>
        </View>
        {adsReady && canShowPrivacyOptions() ? (
          <Pressable accessibilityRole="button" onPress={showPrivacyOptions} hitSlop={8} style={styles.privacy}>
            <Text style={styles.privacyText}>GİZLİLİK TERCİHLERİ</Text>
          </Pressable>
        ) : null}
      </Animated.View>

      <Modal visible={rulesOpen} transparent animationType="fade" onRequestClose={() => setRulesOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { marginBottom: insets.bottom + 16 }]}>
            <Text style={styles.modalTitle}>NASIL OYNANIR</Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalContent}>
              {RULES.map((rule) => (
                <View key={rule.title} style={styles.rule}>
                  <Text style={styles.ruleTitle}>{rule.title}</Text>
                  <Text style={styles.ruleText}>{rule.text}</Text>
                </View>
              ))}
            </ScrollView>
            <NeonButton label="ANLADIM" compact onPress={() => setRulesOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagline: {
    marginTop: 22,
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 12,
    letterSpacing: 4,
  },
  menu: {
    alignItems: 'center',
  },
  menuButton: {
    width: '100%',
    maxWidth: 340,
    marginBottom: 14,
  },
  progressRow: {
    width: '100%',
    maxWidth: 340,
    marginTop: 8,
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.gridLine,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    backgroundColor: COLORS.neonRose,
  },
  progressText: {
    marginTop: 8,
    color: COLORS.textFaint,
    fontFamily: FONTS.body,
    fontSize: 12,
    letterSpacing: 1,
  },
  privacy: {
    alignSelf: 'center',
    marginTop: 14,
  },
  privacyText: {
    color: COLORS.textFaint,
    fontFamily: FONTS.label,
    fontSize: 11,
    letterSpacing: 2,
  },
  toggles: {
    flexDirection: 'row',
    marginTop: 20,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    paddingVertical: 6,
  },
  toggleDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
    borderWidth: 1.5,
    borderColor: COLORS.textFaint,
  },
  toggleDotOn: {
    backgroundColor: COLORS.neonRose,
    borderColor: COLORS.neonRose,
  },
  toggleText: {
    color: COLORS.textMuted,
    fontFamily: FONTS.label,
    fontSize: 12,
    letterSpacing: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 9, 12, 0.85)',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
  },
  modalCard: {
    maxHeight: '80%',
    borderRadius: 26,
    padding: 22,
    backgroundColor: COLORS.surfaceRaised,
    borderWidth: 1,
    borderColor: COLORS.neonRoseDim,
  },
  modalTitle: {
    color: COLORS.neonRose,
    fontFamily: FONTS.label,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: 12,
  },
  modalScroll: {
    marginBottom: 16,
  },
  modalContent: {
    paddingBottom: 4,
  },
  rule: {
    marginBottom: 14,
  },
  ruleTitle: {
    color: COLORS.roseGold,
    fontFamily: FONTS.label,
    fontWeight: '600',
    fontSize: 15,
    marginBottom: 4,
  },
  ruleText: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
