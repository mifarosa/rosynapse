/**
 * Native (iOS / Android) ads via Google AdMob.
 *
 * - Consent: Google UMP form (GDPR etc.) first, then Apple's App Tracking
 *   Transparency prompt on iOS, then the SDK is initialised.
 * - Placements: an anchored banner on the level select screen, an occasional
 *   interstitial at a natural break (before the next level) and an optional
 *   rewarded ad that unlocks a hint.
 * - Expo Go has no AdMob native module, so ads are disabled there and the
 *   library is only required lazily; the game keeps working without ads.
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { getTrackingPermissionsAsync, requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import {
  AD_UNITS,
  INTERSTITIAL_EVERY_N_CLEARS,
  INTERSTITIAL_MIN_INTERVAL_MS,
  INTERSTITIAL_MIN_LEVEL,
} from './adConfig';

export type HintAdResult = 'rewarded' | 'dismissed' | 'unavailable';

type AdsLib = typeof import('react-native-google-mobile-ads');
type InterstitialInstance = ReturnType<AdsLib['InterstitialAd']['createForAdRequest']>;
type RewardedInstance = ReturnType<AdsLib['RewardedAd']['createForAdRequest']>;

const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** True when this build can show ads at all. */
export const ADS_SUPPORTED = !IS_EXPO_GO;

let lib: AdsLib | null = null;
let ready = false;
let initPromise: Promise<void> | null = null;
let privacyOptionsRequired = false;
const readyListeners = new Set<(value: boolean) => void>();

let interstitial: InterstitialInstance | null = null;
let interstitialLoaded = false;
let rewarded: RewardedInstance | null = null;
let rewardedLoaded = false;

let clearsSinceInterstitial = 0;
let lastInterstitialAt = 0;
let interstitialDue = false;

function loadLibrary(): AdsLib | null {
  if (!ADS_SUPPORTED) {
    return null;
  }
  if (!lib) {
    try {
      // Required lazily so Expo Go never touches the missing native module.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      lib = require('react-native-google-mobile-ads') as AdsLib;
    } catch (error) {
      console.warn('[ads] library unavailable', error);
      lib = null;
    }
  }
  return lib;
}

function unitId(kind: 'banner' | 'interstitial' | 'rewarded'): string {
  const ads = loadLibrary();
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const configured = AD_UNITS[platform][kind];
  if (configured && !__DEV__) {
    return configured;
  }
  if (!ads) {
    return '';
  }
  if (kind === 'banner') {
    return ads.TestIds.ADAPTIVE_BANNER;
  }
  return kind === 'interstitial' ? ads.TestIds.INTERSTITIAL : ads.TestIds.REWARDED;
}

function setReady(value: boolean) {
  ready = value;
  readyListeners.forEach((listener) => listener(value));
}

function prepareInterstitial(ads: AdsLib) {
  interstitial = ads.InterstitialAd.createForAdRequest(unitId('interstitial'));
  interstitialLoaded = false;
  interstitial.addAdEventListener(ads.AdEventType.LOADED, () => {
    interstitialLoaded = true;
  });
  interstitial.addAdEventListener(ads.AdEventType.ERROR, () => {
    interstitialLoaded = false;
  });
  interstitial.addAdEventListener(ads.AdEventType.CLOSED, () => {
    interstitialLoaded = false;
    interstitial?.load();
  });
  interstitial.load();
}

function prepareRewarded(ads: AdsLib) {
  rewarded = ads.RewardedAd.createForAdRequest(unitId('rewarded'));
  rewardedLoaded = false;
  rewarded.addAdEventListener(ads.RewardedAdEventType.LOADED, () => {
    rewardedLoaded = true;
  });
  rewarded.addAdEventListener(ads.AdEventType.ERROR, () => {
    rewardedLoaded = false;
  });
  rewarded.load();
}

export function initAds(): Promise<void> {
  if (initPromise) {
    return initPromise;
  }
  initPromise = (async () => {
    const ads = loadLibrary();
    if (!ads) {
      return;
    }
    try {
      const consent = await ads.AdsConsent.gatherConsent();
      privacyOptionsRequired =
        consent.privacyOptionsRequirementStatus === ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
      if (!consent.canRequestAds) {
        return;
      }
      if (Platform.OS === 'ios') {
        const current = await getTrackingPermissionsAsync();
        if (current.canAskAgain && current.status === 'undetermined') {
          await requestTrackingPermissionsAsync();
        }
      }
      await ads.default().initialize();
      prepareInterstitial(ads);
      prepareRewarded(ads);
      setReady(true);
    } catch (error) {
      console.warn('[ads] init failed', error);
    }
  })();
  return initPromise;
}

/** Re-renders when ads become available (after consent + init). */
export function useAdsReady(): boolean {
  const [value, setValue] = useState(ready);
  useEffect(() => {
    readyListeners.add(setValue);
    setValue(ready);
    return () => {
      readyListeners.delete(setValue);
    };
  }, []);
  return value;
}

/** Counts cleared levels and marks an interstitial as due when the policy allows it. */
export function onLevelCleared(levelId: number): void {
  if (levelId < INTERSTITIAL_MIN_LEVEL) {
    return;
  }
  clearsSinceInterstitial += 1;
  const longEnough = Date.now() - lastInterstitialAt >= INTERSTITIAL_MIN_INTERVAL_MS;
  if (clearsSinceInterstitial >= INTERSTITIAL_EVERY_N_CLEARS && longEnough) {
    interstitialDue = true;
  }
}

/** Shows a pending interstitial at a natural break. Resolves when it is closed (or skipped). */
export function showInterstitialIfDue(): Promise<void> {
  const ads = loadLibrary();
  if (!ads || !ready || !interstitialDue || !interstitial || !interstitialLoaded) {
    return Promise.resolve();
  }
  const ad = interstitial;
  interstitialDue = false;
  clearsSinceInterstitial = 0;
  lastInterstitialAt = Date.now();
  return new Promise<void>((resolve) => {
    const stopClosed = ad.addAdEventListener(ads.AdEventType.CLOSED, () => {
      stopClosed();
      resolve();
    });
    ad.show().catch(() => {
      stopClosed();
      resolve();
    });
  });
}

/** Offers a rewarded ad in exchange for a hint. */
export function showRewardedForHint(): Promise<HintAdResult> {
  const ads = loadLibrary();
  if (!ads || !ready || !rewarded || !rewardedLoaded) {
    return Promise.resolve('unavailable');
  }
  const ad = rewarded;
  return new Promise<HintAdResult>((resolve) => {
    let earned = false;
    const stopReward = ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => {
      earned = true;
    });
    const stopClosed = ad.addAdEventListener(ads.AdEventType.CLOSED, () => {
      stopReward();
      stopClosed();
      // A rewarded ad can only be shown once; prepare a fresh one.
      prepareRewarded(ads);
      resolve(earned ? 'rewarded' : 'dismissed');
    });
    ad.show().catch(() => {
      stopReward();
      stopClosed();
      resolve('unavailable');
    });
  });
}

export function canShowPrivacyOptions(): boolean {
  return privacyOptionsRequired;
}

export async function showPrivacyOptions(): Promise<void> {
  const ads = loadLibrary();
  if (!ads) {
    return;
  }
  try {
    await ads.AdsConsent.showPrivacyOptionsForm();
  } catch (error) {
    console.warn('[ads] privacy options failed', error);
  }
}

/** Anchored adaptive banner; renders nothing until ads are ready. */
export function AdBanner() {
  const adsReady = useAdsReady();
  const ads = adsReady ? loadLibrary() : null;
  if (!ads) {
    return null;
  }
  const { BannerAd, BannerAdSize } = ads;
  return (
    <View style={styles.banner}>
      <BannerAd unitId={unitId('banner')} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    width: '100%',
  },
});
