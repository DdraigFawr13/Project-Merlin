// Turn the phone's orientation into the wand tip's path (P4.S2, reworked after Morgan's play on a
// Pixel). The phone is the wand's handle: the wand runs on out of its top edge, a set length
// (`wandLengthCm` in the data, a regular wand of about 30 cm). As the hand turns, the tip moves on
// a sphere around the hand, and the trace is where the tip goes, seen on a canvas square to where
// the wand first pointed, with the canvas's right edge level. Each sample is DeviceOrientationEvent's
// alpha, beta and gamma, which iOS and Android both report as the spec says (Z-X'-Y' angles, world
// x east, y north, z up). Hand movement without turning is not seen: phones cannot measure it well.
import type { OrientationSample, PathPoint, Vec3 } from './types.ts';

const RAD = Math.PI / 180;

/** The wand's direction in the phone's frame: straight on out of the top edge. */
const WAND: Vec3 = { x: 0, y: 1, z: 0 };

/** A phone-frame direction in the world for one orientation (R = Rz(alpha) Rx(beta) Ry(gamma)). */
export function inWorld(o: { alpha: number; beta: number; gamma: number }, v: Vec3 = WAND): Vec3 {
  const [ca, sa] = [Math.cos(o.alpha * RAD), Math.sin(o.alpha * RAD)];
  const [cb, sb] = [Math.cos(o.beta * RAD), Math.sin(o.beta * RAD)];
  const [cg, sg] = [Math.cos(o.gamma * RAD), Math.sin(o.gamma * RAD)];
  const x1 = cg * v.x + sg * v.z;
  const y1 = v.y;
  const z1 = -sg * v.x + cg * v.z;
  const y2 = cb * y1 - sb * z1;
  const z2 = sb * y1 + cb * z1;
  return { x: ca * x1 - sa * y2, y: sa * x1 + ca * y2, z: z2 };
}

const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/**
 * The canvas a swing is drawn on: square to where the wand first pointed, its right edge level.
 * A wand pointed straight up or down falls back to the phone's own right edge.
 */
export function canvasOf(first: { alpha: number; beta: number; gamma: number }) {
  const ahead = inWorld(first);
  let right = cross(ahead, { x: 0, y: 0, z: 1 });
  if (Math.hypot(right.x, right.y, right.z) < 0.2) right = inWorld(first, { x: 1, y: 0, z: 0 });
  right = unit(right);
  const up = unit(cross(right, ahead));
  return { ahead, right, up };
}

/**
 * Follows the tip from a first orientation: each later orientation gives the tip's offset in
 * centimetres, x right and y up on the canvas square to where the wand first pointed. `away` is how
 * far the wand has turned from that first direction (0 ahead, 1 at right angles, 2 behind).
 */
export function tipTracker(first: { alpha: number; beta: number; gamma: number }, lengthCm: number) {
  const c = canvasOf(first);
  const x0 = lengthCm * dot(c.ahead, c.right);
  const y0 = lengthCm * dot(c.ahead, c.up);
  return (s: { alpha: number; beta: number; gamma: number }) => {
    const w = inWorld(s);
    return { x: lengthCm * dot(w, c.right) - x0, y: lengthCm * dot(w, c.up) - y0, away: 1 - dot(w, c.ahead) };
  };
}

/** The tip's path in centimetres, x right and y up on that canvas, from where the tip started. */
export function pathFromOrientation(samples: readonly OrientationSample[], lengthCm: number): PathPoint[] {
  if (samples.length === 0) return [];
  const tip = tipTracker(samples[0], lengthCm);
  return samples.map((s) => {
    const p = tip(s);
    return { x: p.x, y: p.y, t: s.t };
  });
}
