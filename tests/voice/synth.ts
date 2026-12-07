// Built voices for voice tests: words made of vowel, nasal, fricative and stop sounds by a simple
// formant synthesiser, said by a seeded "speaker" with its own pitch, pace and noise. Not real
// speech (VER-07): it proves the pipeline splits, reads and grades, not that it hears people.
import type { Recording } from '../../src/engine/voice/index.ts';
import { rng } from '../runes/synth.ts';

export const RATE = 16000;

type Sound =
  | { k: 'v'; f1: number; f2: number; ms: number }
  | { k: 'n'; f2: number; ms: number }
  | { k: 'f'; ms: number; hi: boolean }
  | { k: 's'; ms: number };

const V = (f1: number, f2: number, ms = 130): Sound => ({ k: 'v', f1, f2, ms });
const I = V(400, 2000);
const E = V(550, 1800);
const A = V(750, 1200);
const U = V(320, 850);
const R = V(450, 1300, 60);
const L = V(350, 1000, 60);
const W = V(300, 700, 50);
const N: Sound = { k: 'n', f2: 1700, ms: 70 };
const M: Sound = { k: 'n', f2: 1000, ms: 70 };
const S: Sound = { k: 'f', ms: 110, hi: true };
const F: Sound = { k: 'f', ms: 90, hi: false };
const STOP: Sound = { k: 's', ms: 50 };

export const WORDS: Record<string, Sound[]> = {
  ignis: [I, STOP, N, I, S],
  aqua: [A, STOP, W, A],
  lux: [L, U, STOP, S],
  sphaera: [S, STOP, E, R, A],
  unda: [U, N, STOP, A],
  murus: [M, U, R, U, S],
  magna: [M, A, STOP, N, A],
};

export interface Speaker {
  seed?: number;
  /** Voice pitch in Hz. */
  pitch?: number;
  /** Duration multiplier: 1 is the speaker's normal pace, 0.5 twice as fast. */
  pace?: number;
  /** Loudness, 0 to 1. */
  gain?: number;
  /** Background noise level. */
  noise?: number;
  /** Formant shift as a multiplier, for a word said a little differently. */
  shift?: number;
}

function resonance(f: number, centre: number, bw = 90) {
  const d = (f - centre) / bw;
  return 1 / (1 + d * d);
}

/** Samples for one word. */
function word(sounds: Sound[], sp: Required<Speaker>, rand: () => number): number[] {
  const out: number[] = [];
  let phase = 0;
  for (const s of sounds) {
    const n = Math.round(((s.ms * sp.pace) / 1000) * RATE);
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / 80, (n - i) / 80);
      let v = 0;
      if (s.k === 'v' || s.k === 'n') {
        const f0 = sp.pitch * (1 + 0.03 * Math.sin(((2 * Math.PI * (out.length + i)) / RATE) * 3));
        phase += (2 * Math.PI * f0) / RATE;
        const f1 = s.k === 'v' ? s.f1 * sp.shift : 250;
        const f2 = s.f2 * sp.shift;
        const amp = s.k === 'v' ? 0.5 : 0.18;
        for (let h = 1; h * f0 < 4000; h++) {
          const g = resonance(h * f0, f1) + 0.6 * resonance(h * f0, f2) + 0.25 * resonance(h * f0, 2600);
          v += (amp * g * Math.sin(h * phase)) / Math.sqrt(h);
        }
      } else if (s.k === 'f') {
        // white noise; flipping every other sample moves it up to the top of the band, for s
        const w = rand() * 2 - 1;
        v = s.hi ? 0.25 * w * (i % 2 ? 1 : -1) : 0.12 * w;
      } else {
        v = i > n - 60 ? 0.2 * (rand() * 2 - 1) : 0; // closure, then a burst
      }
      out.push(v * env * sp.gain);
    }
  }
  return out;
}

/** Say words with silences between them (ms), into one recording with lead-in and tail silence. */
export function say(
  words: string[],
  speaker: Speaker = {},
  opts: { gapsMs?: number[]; leadMs?: number; tailMs?: number; cutLastMs?: number } = {},
): Recording {
  const sp: Required<Speaker> = {
    seed: 1,
    pitch: 120,
    pace: 1,
    gain: 0.8,
    noise: 0.002,
    shift: 1,
    ...speaker,
  };
  const rand = rng(sp.seed);
  const silence = (ms: number) => new Array<number>(Math.round((ms / 1000) * RATE)).fill(0);
  const out: number[] = silence(opts.leadMs ?? 250);
  words.forEach((w, i) => {
    if (i > 0) out.push(...silence(opts.gapsMs?.[i - 1] ?? 120));
    out.push(...word(WORDS[w], sp, rand));
  });
  if (opts.cutLastMs) out.length -= Math.round((opts.cutLastMs / 1000) * RATE);
  out.push(...silence(opts.cutLastMs ? 0 : (opts.tailMs ?? 300)));
  return { samples: out.map((v) => v + sp.noise * (rand() * 2 - 1)), rate: RATE };
}
