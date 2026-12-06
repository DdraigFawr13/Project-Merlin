// Built traces for rune tests: a template drawn by a seeded "hand" with size, slant, position,
// wobble and jitter, sampled at 60 Hz. Tests only; the engine never sees randomness (GAME-01).
import { resamplePath } from '../../src/engine/runes/geometry.ts';
import type { Point, RuneTemplate, RuneTrace, Stroke } from '../../src/engine/runes/index.ts';

/** mulberry32: small seeded generator, tests only. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Hand {
  /** Pixels per template unit (the template box is 0-100). */
  scale?: number;
  /** Rotation in degrees. */
  slant?: number;
  /** Per-point jitter in pixels. */
  jitter?: number;
  /** Smooth wobble amplitude in pixels. */
  wobble?: number;
  /** Wobble periods per stroke: 1 bends the stroke, 4 or more makes it shake. */
  waves?: number;
  /** Total drawing time from first touch to last lift. */
  durationMs?: number;
}

const HZ = 60;

/** Draw strokes (template coordinates) with a hand. Returns a trace in screen pixels. */
export function draw(strokes: readonly (readonly Point[])[], hand: Hand = {}, rand = rng(1)): RuneTrace {
  const { scale = 2, slant = 0, jitter = 0, wobble = 0, waves = 1, durationMs = 1200 } = hand;
  const rad = (slant * Math.PI) / 180;
  const samples = Math.max(strokes.length * 2, Math.round((durationMs / 1000) * HZ));
  const lengths = strokes.map((s) =>
    s.slice(1).reduce((d, p, i) => d + Math.hypot(p.x - s[i].x, p.y - s[i].y), 0),
  );
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  const gap = 150; // ms finger up between strokes, inside the duration
  const drawMs = Math.max(1, durationMs - gap * (strokes.length - 1));
  let t = 0;
  const out: Stroke[] = strokes.map((s, i) => {
    const n = Math.max(2, Math.round((samples * lengths[i]) / total));
    const strokeMs = (drawMs * lengths[i]) / total;
    const phase = rand() * Math.PI * 2;
    const pts = resamplePath(s, n).map((p, k) => {
      const w = wobble * Math.sin(phase + (k / n) * Math.PI * 2 * waves);
      const x = p.x * scale + w + (rand() - 0.5) * 2 * jitter;
      const y = p.y * scale - w + (rand() - 0.5) * 2 * jitter;
      return {
        x: 200 + x * Math.cos(rad) - y * Math.sin(rad),
        y: 300 + x * Math.sin(rad) + y * Math.cos(rad),
        t: Math.round(t + (strokeMs * k) / (n - 1)),
      };
    });
    t += strokeMs + gap;
    return pts;
  });
  return { strokes: out };
}

/** A casual but deliberate hand: random size, slant, wobble and speed inside sane limits. */
export function casual(tpl: RuneTemplate, rand: () => number): RuneTrace {
  const [min, max] = tpl.durationMs;
  return draw(
    tpl.strokes,
    {
      scale: 1.5 + rand() * 1.5,
      slant: (rand() - 0.5) * 20,
      jitter: 1 + rand() * 3,
      wobble: rand() * 8,
      durationMs: min + rand() * (max - min),
    },
    rand,
  );
}

/** A careless hand: big wobble, jitter and tilt at a sane speed (P2.S1 stricter grading). */
export function sloppy(tpl: RuneTemplate, rand: () => number): RuneTrace {
  const [min, max] = tpl.durationMs;
  return draw(
    tpl.strokes,
    { scale: 2, slant: (rand() - 0.5) * 30, jitter: 4, wobble: 8 + rand() * 8, durationMs: (min + max) / 2 },
    rand,
  );
}
