// How a cast feels (P5.S3, D-023): a soft tone made on the phone and a short buzz, by band.
// Tones are synthesised with Web Audio (no sound files, nothing to licence or download); the
// AudioContext starts on the first cast, which always follows a tap. Settings can turn either off.
// Display only: nothing here changes a grade or a rule (GAME-02).
import type { Band } from '../engine/casting/index.ts';
import { settings } from './settings.svelte.ts';

/** Partials (Hz), loudness and length (s) per band: brighter and longer for better casts. */
const tones: Record<Band, { notes: number[]; gain: number; length: number }> = {
  strong: { notes: [523.25, 783.99, 1046.5], gain: 0.16, length: 1.4 },
  sound: { notes: [523.25, 783.99], gain: 0.13, length: 1.0 },
  weak: { notes: [392.0], gain: 0.1, length: 0.7 },
  fizzle: { notes: [], gain: 0.09, length: 0.45 },
};
/** Vibration patterns (ms on, off, on). */
const buzz: Record<Band, number[]> = { strong: [18, 50, 18], sound: [18], weak: [12], fizzle: [40] };

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (ctx) return ctx;
  const AC =
    globalThis.AudioContext ??
    (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function chime(a: AudioContext, band: Band) {
  const t = a.currentTime;
  const { notes, gain, length } = tones[band];
  const out = a.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(gain, t + 0.02);
  out.gain.exponentialRampToValueAtTime(0.0001, t + length);
  out.connect(a.destination);
  notes.forEach((f, i) => {
    const o = a.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = a.createGain();
    g.gain.value = 1 / (i + 1.5); // upper partials softer
    o.connect(g).connect(out);
    o.start(t + i * 0.06); // a little spread, like a struck bell
    o.stop(t + length);
  });
}

/** A fizzle: a short breath of noise that falls away, like a match going out. */
function fizzle(a: AudioContext) {
  const t = a.currentTime;
  const { gain, length } = tones.fizzle;
  const frames = Math.floor(a.sampleRate * length);
  const buf = a.createBuffer(1, frames, a.sampleRate);
  const data = buf.getChannelData(0);
  // Fixed pattern, not Math.random: the same fizzle every time (GAME-01 spirit, and testable).
  let x = 12345;
  for (let i = 0; i < frames; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    data[i] = (x / 1073741824 - 1) * (1 - i / frames);
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2400, t);
  lp.frequency.exponentialRampToValueAtTime(300, t + length);
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(lp).connect(g).connect(a.destination);
  src.start(t);
}

/** Play the cast's tone and buzz, as Settings allow. Safe to call anywhere: it never throws. */
export function castFeel(band: Band): void {
  try {
    if (settings.data.vibrate && typeof navigator.vibrate === 'function') navigator.vibrate(buzz[band]);
  } catch {
    // Some browsers refuse vibration; the cast goes on.
  }
  if (!settings.data.sound) return;
  const a = audio();
  if (!a) return;
  try {
    if (a.state === 'suspended') void a.resume();
    if (band === 'fizzle') fizzle(a);
    else chime(a, band);
  } catch {
    // Audio refused (no output device, blocked): silence is fine.
  }
}
