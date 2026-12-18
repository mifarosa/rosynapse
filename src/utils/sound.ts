/**
 * Procedural sound effects.
 *
 * No audio files are shipped: every sound is synthesised at runtime into a
 * 16-bit PCM WAV buffer, encoded to base64 in memory and handed to expo-audio
 * as a `data:audio/wav;base64,...` URI (supported natively on iOS and Android).
 *
 * Note: expo-av was removed after Expo SDK 54; expo-audio is its official
 * successor and the module available in current Expo Go builds.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const SAMPLE_RATE = 22050;

/** Pentatonic scale (C D E G A) across three octaves, starting at C4. */
const PENTATONIC_SEMITONES = [0, 2, 4, 7, 9];
const C4 = 261.63;
export const COMBO_NOTE_COUNT = 15;

export type EffectName = 'tap' | 'rotate' | 'mirror' | 'prism' | 'win' | 'fail' | 'click' | 'reset';

interface Harmonic {
  /** Frequency multiplier relative to the base frequency. */
  ratio: number;
  gain: number;
}

interface ToneSpec {
  frequency: number;
  /** Optional end frequency for a linear glide. */
  endFrequency?: number;
  duration: number;
  /** Exponential decay rate (1/s). Higher = shorter pluck. */
  decay: number;
  attack?: number;
  partials?: Harmonic[];
  gain?: number;
  /** Start offset (seconds) when mixing several tones into one buffer. */
  offset?: number;
}

// ---------------------------------------------------------------------------
// WAV + base64 helpers (pure, in-memory)
// ---------------------------------------------------------------------------

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Encodes raw bytes to base64 without relying on btoa/Buffer. */
export function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  let line = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    line +=
      BASE64_ALPHABET[(n >> 18) & 63] +
      BASE64_ALPHABET[(n >> 12) & 63] +
      BASE64_ALPHABET[(n >> 6) & 63] +
      BASE64_ALPHABET[n & 63];
    if (line.length >= 4096) {
      chunks.push(line);
      line = '';
    }
  }
  const remaining = bytes.length - i;
  if (remaining === 1) {
    const n = bytes[i] << 16;
    line += BASE64_ALPHABET[(n >> 18) & 63] + BASE64_ALPHABET[(n >> 12) & 63] + '==';
  } else if (remaining === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    line +=
      BASE64_ALPHABET[(n >> 18) & 63] +
      BASE64_ALPHABET[(n >> 12) & 63] +
      BASE64_ALPHABET[(n >> 6) & 63] +
      '=';
  }
  chunks.push(line);
  return chunks.join('');
}

/** Wraps mono float samples (-1..1) into a 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number = SAMPLE_RATE): Uint8Array {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buffer);
}

/** Synthesises one or more tones into a single normalised sample buffer. */
export function renderTones(tones: ToneSpec[], sampleRate: number = SAMPLE_RATE): Float32Array {
  const totalDuration = tones.reduce((max, t) => Math.max(max, (t.offset ?? 0) + t.duration), 0);
  const length = Math.ceil(totalDuration * sampleRate);
  const out = new Float32Array(length);

  for (const tone of tones) {
    const partials = tone.partials ?? [{ ratio: 1, gain: 1 }];
    const start = Math.floor((tone.offset ?? 0) * sampleRate);
    const count = Math.floor(tone.duration * sampleRate);
    const attack = tone.attack ?? 0.004;
    const release = Math.min(0.03, tone.duration * 0.25);
    const gain = tone.gain ?? 1;
    const phases = partials.map(() => 0);

    for (let i = 0; i < count && start + i < length; i += 1) {
      const t = i / sampleRate;
      const progress = i / count;
      const freq =
        tone.endFrequency !== undefined
          ? tone.frequency + (tone.endFrequency - tone.frequency) * progress
          : tone.frequency;

      let envelope = Math.exp(-tone.decay * t);
      if (t < attack) {
        envelope *= t / attack;
      }
      const timeLeft = tone.duration - t;
      if (timeLeft < release) {
        envelope *= Math.max(0, timeLeft / release);
      }

      let sample = 0;
      for (let p = 0; p < partials.length; p += 1) {
        phases[p] += (2 * Math.PI * freq * partials[p].ratio) / sampleRate;
        sample += Math.sin(phases[p]) * partials[p].gain;
      }
      out[start + i] += sample * envelope * gain;
    }
  }

  // Normalise to a comfortable peak to avoid clipping.
  let peak = 0;
  for (let i = 0; i < out.length; i += 1) {
    peak = Math.max(peak, Math.abs(out[i]));
  }
  if (peak > 0) {
    const scale = 0.82 / peak;
    for (let i = 0; i < out.length; i += 1) {
      out[i] *= scale;
    }
  }
  return out;
}

/** The in-memory WAV generator: tones -> WAV bytes -> base64 string. */
export function createWavBase64(tones: ToneSpec[]): string {
  return bytesToBase64(encodeWav(renderTones(tones)));
}

export function toDataUri(base64: string): string {
  return `data:audio/wav;base64,${base64}`;
}

// ---------------------------------------------------------------------------
// Sound design
// ---------------------------------------------------------------------------

/** Glassy synapse "pluck": fundamental, octave, shimmer and a soft fifth. */
const BELL_PARTIALS: Harmonic[] = [
  { ratio: 1, gain: 1 },
  { ratio: 2, gain: 0.32 },
  { ratio: 3, gain: 0.12 },
  { ratio: 1.004, gain: 0.35 },
  { ratio: 1.5, gain: 0.06 },
];

export function comboFrequency(index: number): number {
  const octave = Math.floor(index / PENTATONIC_SEMITONES.length);
  const semitone = PENTATONIC_SEMITONES[index % PENTATONIC_SEMITONES.length] + octave * 12;
  return C4 * Math.pow(2, semitone / 12);
}

function comboNoteTones(index: number): ToneSpec[] {
  const frequency = comboFrequency(index);
  return [
    { frequency, duration: 0.5, decay: 6.5, partials: BELL_PARTIALS },
    // A short bright transient gives each explosion a crisp "pop".
    { frequency: frequency * 4, duration: 0.05, decay: 60, gain: 0.25 },
  ];
}

const EFFECTS: Record<EffectName, ToneSpec[]> = {
  tap: [
    { frequency: 1046.5, duration: 0.12, decay: 28, partials: BELL_PARTIALS, gain: 0.9 },
    { frequency: 523.25, duration: 0.14, decay: 22, gain: 0.5 },
  ],
  rotate: [
    { frequency: 880, endFrequency: 1320, duration: 0.11, decay: 16, partials: [{ ratio: 1, gain: 1 }, { ratio: 2, gain: 0.25 }] },
  ],
  mirror: [{ frequency: 2093, duration: 0.16, decay: 24, partials: [{ ratio: 1, gain: 1 }, { ratio: 2.76, gain: 0.3 }], gain: 0.6 }],
  // Two detuned glassy tones that drift apart, like a beam splitting in two.
  prism: [
    { frequency: 1568, endFrequency: 1480, duration: 0.2, decay: 16, partials: [{ ratio: 1, gain: 1 }, { ratio: 3.01, gain: 0.2 }], gain: 0.55 },
    { frequency: 1568, endFrequency: 1661, duration: 0.2, decay: 16, partials: [{ ratio: 1, gain: 1 }, { ratio: 3.01, gain: 0.2 }], gain: 0.55, offset: 0.015 },
  ],
  win: [
    { frequency: comboFrequency(5), duration: 0.9, decay: 3.2, partials: BELL_PARTIALS, offset: 0 },
    { frequency: comboFrequency(7), duration: 0.9, decay: 3.2, partials: BELL_PARTIALS, offset: 0.09 },
    { frequency: comboFrequency(8), duration: 0.9, decay: 3.2, partials: BELL_PARTIALS, offset: 0.18 },
    { frequency: comboFrequency(10), duration: 1.2, decay: 2.4, partials: BELL_PARTIALS, offset: 0.27 },
    { frequency: comboFrequency(12), duration: 1.2, decay: 2.2, partials: BELL_PARTIALS, offset: 0.36, gain: 0.7 },
  ],
  fail: [
    { frequency: 392, endFrequency: 330, duration: 0.32, decay: 5, partials: [{ ratio: 1, gain: 1 }, { ratio: 1.5, gain: 0.2 }] },
    { frequency: 311, endFrequency: 233, duration: 0.5, decay: 4, partials: [{ ratio: 1, gain: 1 }, { ratio: 2, gain: 0.2 }], offset: 0.2 },
  ],
  click: [{ frequency: 1318.5, duration: 0.05, decay: 60, gain: 0.7 }],
  reset: [{ frequency: 988, endFrequency: 392, duration: 0.18, decay: 10, partials: [{ ratio: 1, gain: 1 }, { ratio: 2, gain: 0.2 }], gain: 0.8 }],
};

const EFFECT_VOLUME: Record<EffectName, number> = {
  tap: 0.7,
  rotate: 0.55,
  mirror: 0.45,
  prism: 0.45,
  win: 0.9,
  fail: 0.7,
  click: 0.4,
  reset: 0.55,
};

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------

let enabled = true;
let initPromise: Promise<void> | null = null;
const effectPlayers = new Map<EffectName, AudioPlayer>();
const comboPlayers: AudioPlayer[] = [];

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function createPlayer(base64: string, volume: number): AudioPlayer | null {
  try {
    const player = createAudioPlayer({ uri: toDataUri(base64) }, { keepAudioSessionActive: true });
    player.volume = volume;
    return player;
  } catch (error) {
    console.warn('[sound] could not create player', error);
    return null;
  }
}

/**
 * Generates every sound and prepares players. Safe to call several times;
 * work is spread across frames so it never blocks the UI thread for long.
 */
export function initSound(): Promise<void> {
  if (initPromise) {
    return initPromise;
  }
  initPromise = (async () => {
    try {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
    } catch (error) {
      console.warn('[sound] audio mode not set', error);
    }
    for (const name of Object.keys(EFFECTS) as EffectName[]) {
      const player = createPlayer(createWavBase64(EFFECTS[name]), EFFECT_VOLUME[name]);
      if (player) {
        effectPlayers.set(name, player);
      }
      await yieldToUi();
    }
    for (let i = 0; i < COMBO_NOTE_COUNT; i += 1) {
      const player = createPlayer(createWavBase64(comboNoteTones(i)), 0.75);
      if (player) {
        comboPlayers[i] = player;
      }
      await yieldToUi();
    }
  })();
  return initPromise;
}

function restart(player: AudioPlayer | undefined) {
  if (!enabled || !player) {
    return;
  }
  try {
    // Players do not rewind automatically after finishing.
    player
      .seekTo(0)
      .then(() => player.play())
      .catch(() => undefined);
  } catch (error) {
    console.warn('[sound] playback failed', error);
  }
}

export function playEffect(name: EffectName) {
  restart(effectPlayers.get(name));
}

/** Plays the rising pentatonic note for the given combo step (0 = C4). */
export function playComboNote(step: number) {
  const index = Math.max(0, Math.min(COMBO_NOTE_COUNT - 1, step));
  restart(comboPlayers[index]);
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

export function isSoundEnabled(): boolean {
  return enabled;
}
