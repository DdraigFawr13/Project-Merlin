// Built swings for wand tests: a gesture's path swung by a seeded "hand" (size, tilt, jitter,
// shake, time), turned into the gyroscope samples a phone would give, held flat like a wand or
// upright. Tests only; the engine never sees randomness (GAME-01).
import { resample } from '../../src/engine/wand/index.ts';
import type { Gesture, MotionSample, Vec3 } from '../../src/engine/wand/index.ts';
import { rng } from '../runes/synth.ts';

export { rng };

type M3 = number[][];
const mul = (a: M3, b: M3): M3 =>
  a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const tr = (a: M3): M3 => [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[j][i]));
const rotX = (d: number): M3 => {
  const [c, s] = [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
};
const rotZ = (d: number): M3 => {
  const [c, s] = [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
};

export interface Hand {
  /** Swing size in degrees (the larger side). */
  spanDeg?: number;
  /** Tilt of the whole gesture in degrees. */
  tilt?: number;
  /** Per-sample jitter in degrees. */
  jitter?: number;
  /** Smooth wobble amplitude in degrees, and its periods per swing. */
  wobble?: number;
  waves?: number;
  durationMs?: number;
  /** flat: screen up, top ahead (the wand hold); upright: screen to the player. */
  hold?: 'flat' | 'upright';
}

export interface Swing {
  samples: MotionSample[];
  /** accelerationIncludingGravity at the start, in the phone's frame. */
  gravity: Vec3;
}

/** Swing a path given as x right, y up points in a 0-100 box. */
export function swingPath(points: readonly (readonly [number, number])[], hand: Hand = {}, seed = 1): Swing {
  const r = rng(seed);
  const {
    spanDeg = 60,
    tilt = 0,
    jitter = 0,
    wobble = 0,
    waves = 6,
    durationMs = 1200,
    hold = 'flat',
  } = hand;
  const n = Math.max(8, Math.round((durationMs / 1000) * 60));
  // Even speed along the path, eased at both ends like a real swing.
  const even = resample(
    points.map(([x, y]) => ({ x, y })),
    400,
  );
  const phase = r() * Math.PI * 2;
  const c = Math.cos((tilt * Math.PI) / 180);
  const s = Math.sin((tilt * Math.PI) / 180);
  const path = Array.from({ length: n + 1 }, (_, k) => {
    const u = k / n;
    const eased = u * u * (3 - 2 * u);
    const p = even[Math.min(399, Math.round(eased * 399))];
    let x = ((p.x - 50) / 100) * spanDeg;
    let y = ((p.y - 50) / 100) * spanDeg;
    [x, y] = [x * c - y * s, x * s + y * c];
    x += wobble * Math.sin(phase + 2 * Math.PI * waves * u) + jitter * (r() - 0.5) * 2;
    y += wobble * Math.cos(phase + 2 * Math.PI * waves * u) + jitter * (r() - 0.5) * 2;
    return { x, y, t: (durationMs * k) / n };
  });
  // Phone orientation: base hold, pitched so the beam starts level, then yaw and pitch per point.
  const base = rotX(hold === 'flat' ? 45 : 90);
  const at = (x: number, y: number) => mul(rotZ(-x), mul(rotX(y), base));
  const rots = path.map((p) => at(p.x - path[0].x, p.y - path[0].y));
  const samples: MotionSample[] = path.map((p, k) => {
    if (k === 0) return { t: p.t, rate: { alpha: 0, beta: 0, gamma: 0 } };
    const dt = (p.t - path[k - 1].t) / 1000;
    const d = mul(tr(rots[k - 1]), rots[k]);
    const toDeg = 180 / Math.PI / dt;
    return {
      t: p.t,
      rate: {
        beta: ((d[2][1] - d[1][2]) / 2) * toDeg,
        gamma: ((d[0][2] - d[2][0]) / 2) * toDeg,
        alpha: ((d[1][0] - d[0][1]) / 2) * toDeg,
      },
    };
  });
  const up = tr(base).map((row) => row[2] * 9.81);
  return { samples, gravity: { x: up[0], y: up[1], z: up[2] } };
}

export const swing = (g: Gesture, hand: Hand = {}, seed = 1) => swingPath(g.points, hand, seed);
