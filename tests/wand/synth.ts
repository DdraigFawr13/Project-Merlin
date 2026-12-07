// Built swings for wand tests: a gesture's path swung by a seeded "hand" (size, tilt, jitter,
// shake, time), turned into the orientation samples a phone would give, held flat like a wand or
// upright. Tests only; the engine never sees randomness (GAME-01).
import { resample } from '../../src/engine/wand/index.ts';
import { canvasOf } from '../../src/engine/wand/motion.ts';
import type { Gesture, OrientationSample } from '../../src/engine/wand/index.ts';
import { rng } from '../runes/synth.ts';

export { rng };

type M3 = number[][];
const mul = (a: M3, b: M3): M3 =>
  a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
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
  /** DeviceOrientationEvent samples: alpha, beta, gamma in degrees. */
  samples: OrientationSample[];
}

/** Z-X'-Y' angles of a rotation matrix R = Rz(alpha) Rx(beta) Ry(gamma), in degrees. */
/** The smallest rotation taking direction a onto direction b (Rodrigues). */
function turnTo(a: number[], b: number[]): M3 {
  const n = (v: number[]) => {
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const [u, v] = [n(a), n(b)];
  const k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const s = Math.hypot(...k);
  const c = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  if (s < 1e-12) return rotX(0);
  const [x, y, z] = k.map((q) => q / s);
  const t = 1 - c;
  return [
    [c + x * x * t, x * y * t - z * s, x * z * t + y * s],
    [y * x * t + z * s, c + y * y * t, y * z * t - x * s],
    [z * x * t - y * s, z * y * t + x * s, c + z * z * t],
  ];
}

export function eulerOf(r: M3): { alpha: number; beta: number; gamma: number } {
  const d = 180 / Math.PI;
  return {
    alpha: Math.atan2(-r[0][1], r[1][1]) * d,
    beta: Math.asin(Math.max(-1, Math.min(1, r[2][1]))) * d,
    gamma: Math.atan2(-r[2][0], r[2][2]) * d,
  };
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
  // Phone orientation: the base hold (flat and tipped 45 degrees so the beam is level, or upright
  // with the beam 45 degrees up), facing a seeded heading. Each point turns the phone by the
  // smallest rotation that aims the beam at that point of the canvas, as a wrist would.
  const base = mul(rotZ(r() * 360), rotX(hold === 'flat' ? 45 : 90));
  const first = eulerOf(base);
  const cv = canvasOf(first);
  const ahead = [cv.ahead.x, cv.ahead.y, cv.ahead.z];
  const samples: OrientationSample[] = path.map((p) => {
    const [tx, ty] = [
      Math.tan(((p.x - path[0].x) * Math.PI) / 180),
      Math.tan(((p.y - path[0].y) * Math.PI) / 180),
    ];
    const d = [0, 1, 2].map(
      (i) => ahead[i] + tx * [cv.right.x, cv.right.y, cv.right.z][i] + ty * [cv.up.x, cv.up.y, cv.up.z][i],
    );
    return { t: p.t, ...eulerOf(mul(turnTo(ahead, d), base)) };
  });
  return { samples };
}

export const swing = (g: Gesture, hand: Hand = {}, seed = 1) => swingPath(g.points, hand, seed);
