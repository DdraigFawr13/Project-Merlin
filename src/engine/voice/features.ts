// Sound to frames: mel-frequency cepstra (MFCC), the standard speech features (Davis and
// Mermelstein, 1980), in our own code. Each frame: pre-emphasis, a Hamming window, an FFT, a mel
// filter bank, the log, and a DCT; the first cepstrum (overall loudness) is dropped so a louder or
// quieter cast still matches. Speech frames are those well above the take's quietest tenth.
import type { Features, Recording, VoiceSet } from './types.ts';

type Cfg = Pick<
  VoiceSet,
  'frameMs' | 'hopMs' | 'melBands' | 'cepstra' | 'speechAboveFloorDb' | 'speechBelowPeakDb'
>;

/** In-place radix-2 FFT on re/im of a power-of-two length. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

const mel = (f: number) => 2595 * Math.log10(1 + f / 700);
const hz = (m: number) => 700 * (10 ** (m / 2595) - 1);

/** Triangular mel filters from 100 Hz to 8 kHz (or the Nyquist frequency), as weights per FFT bin. */
function melBank(bands: number, nfft: number, rate: number): number[][] {
  const lo = mel(100);
  const hi = mel(Math.min(8000, rate / 2));
  const edges = Array.from(
    { length: bands + 2 },
    (_, i) => (hz(lo + ((hi - lo) * i) / (bands + 1)) * nfft) / rate,
  );
  return Array.from({ length: bands }, (_, b) => {
    const [l, c, r] = [edges[b], edges[b + 1], edges[b + 2]];
    const w: number[] = new Array(nfft / 2 + 1).fill(0);
    for (let k = Math.floor(l); k <= Math.ceil(r) && k <= nfft / 2; k++) {
      if (k > l && k <= c) w[k] = (k - l) / (c - l);
      else if (k > c && k < r) w[k] = (r - k) / (r - c);
    }
    return w;
  });
}

/** Marks speech frames: above the floor by speechAboveFloorDb, and never quieter than speechBelowPeakDb under the peak. */
export function speechFrames(level: readonly number[], cfg: Cfg): boolean[] {
  if (level.length === 0) return [];
  const sorted = [...level].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const peak = sorted[sorted.length - 1];
  const threshold = Math.max(floor + cfg.speechAboveFloorDb, peak - cfg.speechBelowPeakDb);
  return level.map((l) => l >= threshold && l > floor);
}

export function analyse(rec: Recording, cfg: Cfg): Features {
  const { rate } = rec;
  const x = rec.samples;
  const win = Math.round((rate * cfg.frameMs) / 1000);
  const hop = Math.round((rate * cfg.hopMs) / 1000);
  let nfft = 1;
  while (nfft < win) nfft <<= 1;
  const bank = melBank(cfg.melBands, nfft, rate);
  const hamming = Array.from(
    { length: win },
    (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (win - 1)),
  );
  const dct = Array.from({ length: cfg.cepstra }, (_, c) =>
    Array.from({ length: cfg.melBands }, (_, b) => Math.cos((Math.PI * (c + 1) * (b + 0.5)) / cfg.melBands)),
  );
  const frames: number[][] = [];
  const level: number[] = [];
  const re = new Float64Array(nfft);
  const im = new Float64Array(nfft);
  for (let start = 0; start + win <= x.length; start += hop) {
    re.fill(0);
    im.fill(0);
    let energy = 0;
    for (let i = 0; i < win; i++) {
      const s = x[start + i] - 0.97 * (start + i > 0 ? x[start + i - 1] : 0);
      energy += x[start + i] * x[start + i];
      re[i] = s * hamming[i];
    }
    level.push(10 * Math.log10(energy / win + 1e-10));
    fft(re, im);
    const power = Array.from({ length: nfft / 2 + 1 }, (_, k) => re[k] * re[k] + im[k] * im[k]);
    const logMel = bank.map((w) => Math.log(w.reduce((s, wk, k) => s + wk * power[k], 0) + 1e-10));
    frames.push(dct.map((row) => row.reduce((s, d, b) => s + d * logMel[b], 0)));
  }
  return { frames, level, speech: speechFrames(level, cfg), hopMs: cfg.hopMs };
}

/** First and last speech frame, or null when there is none. */
export function speechSpan(speech: readonly boolean[]): [number, number] | null {
  const first = speech.indexOf(true);
  if (first < 0) return null;
  return [first, speech.lastIndexOf(true)];
}
