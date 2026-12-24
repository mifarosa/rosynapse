/**
 * Ad-free implementation, used by the web / PWA build.
 * Metro picks `index.native.tsx` on iOS and Android instead of this file.
 */
export type HintAdResult = 'rewarded' | 'dismissed' | 'unavailable';

/** True when this build can show ads at all. */
export const ADS_SUPPORTED = false;

export async function initAds(): Promise<void> {
  return undefined;
}

export function useAdsReady(): boolean {
  return false;
}

/** Call when a level is cleared; may show an interstitial on native builds. */
export function onLevelCleared(_levelId: number): void {
  return undefined;
}

/** Shows a pending interstitial (if any) at a natural break, e.g. before the next level. */
export async function showInterstitialIfDue(): Promise<void> {
  return undefined;
}

/** Hints are free in the ad-free build. */
export async function showRewardedForHint(): Promise<HintAdResult> {
  return 'unavailable';
}

export function canShowPrivacyOptions(): boolean {
  return false;
}

export async function showPrivacyOptions(): Promise<void> {
  return undefined;
}

export function AdBanner() {
  return null;
}
