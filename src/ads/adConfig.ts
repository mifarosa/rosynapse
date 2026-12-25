/**
 * AdMob configuration.
 *
 * Replace the `null` values with your own ad unit ids from https://apps.admob.com
 * (and the app ids in app.json -> plugins -> react-native-google-mobile-ads).
 * While a value is `null`, or in development builds, Google's official test
 * units are used so you never serve real ads to yourself by accident.
 */
export const AD_UNITS: Record<'ios' | 'android', { banner: string | null; interstitial: string | null; rewarded: string | null }> = {
  ios: {
    banner: 'ca-app-pub-3644579635384474/7547116128',
    interstitial: 'ca-app-pub-3644579635384474/5387856647',
    rewarded: 'ca-app-pub-3644579635384474/4917083355',
  },
  android: {
    banner: 'ca-app-pub-3644579635384474/1689293947',
    interstitial: 'ca-app-pub-3644579635384474/8018577777',
    rewarded: 'ca-app-pub-3644579635384474/9378926758',
  },
};

/** Interstitials never appear before this level has been cleared. */
export const INTERSTITIAL_MIN_LEVEL = 4;
/** Level clears between two interstitials. */
export const INTERSTITIAL_EVERY_N_CLEARS = 3;
/** Minimum time between two interstitials (ms). */
export const INTERSTITIAL_MIN_INTERVAL_MS = 120_000;
