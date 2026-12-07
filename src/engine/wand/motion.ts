// Turn the phone's orientation into the wand tip's path (P4.S2; fixed after Morgan's first swing).
// The phone is a pointer: its beam runs out between the top edge and the back, so the same maths
// serves a phone held flat like a wand (screen up, top ahead) and one held upright (screen to the
// player). Each sample is DeviceOrientationEvent's alpha, beta and gamma, which iOS and Android
// both report as the spec says (Z-X'-Y' angles, world x east, y north, z up). The first build
// integrated DeviceMotionEvent.rotationRate instead, whose axis labels a phone may report
// differently from the spec, and the trail did not follow Morgan's phone.
import type { OrientationSample, PathPoint, Vec3 } from './types.ts';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** The beam, in the phone's frame: halfway between the top edge and the back. */
const BEAM: Vec3 = { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2 };

/** The beam's direction in the world for one orientation (R = Rz(alpha) Rx(beta) Ry(gamma)). */
export function beamInWorld(o: { alpha: number; beta: number; gamma: number }, v: Vec3 = BEAM): Vec3 {
  const [ca, sa] = [Math.cos(o.alpha * RAD), Math.sin(o.alpha * RAD)];
  const [cb, sb] = [Math.cos(o.beta * RAD), Math.sin(o.beta * RAD)];
  const [cg, sg] = [Math.cos(o.gamma * RAD), Math.sin(o.gamma * RAD)];
  // Ry(gamma) v
  const x1 = cg * v.x + sg * v.z;
  const y1 = v.y;
  const z1 = -sg * v.x + cg * v.z;
  // Rx(beta)
  const x2 = x1;
  const y2 = cb * y1 - sb * z1;
  const z2 = sb * y1 + cb * z1;
  // Rz(alpha)
  return { x: ca * x2 - sa * y2, y: sa * x2 + ca * y2, z: z2 };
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
 * The canvas a swing is drawn on: square to where the beam first aimed, its right edge level with
 * the ground. `right` is the beam crossed with world up; a beam aimed straight up or down falls
 * back to the phone's own right edge.
 */
export function canvasOf(first: { alpha: number; beta: number; gamma: number }) {
  const ahead = beamInWorld(first);
  let right = cross(ahead, { x: 0, y: 0, z: 1 });
  if (Math.hypot(right.x, right.y, right.z) < 0.2) right = beamInWorld(first, { x: 1, y: 0, z: 0 });
  right = unit(right);
  const up = unit(cross(right, ahead));
  return { ahead, right, up };
}

/**
 * The tip's path in degrees, x right and y up, as seen on that canvas: the angle the beam has
 * turned right of and above where it first aimed. The same for a phone held flat or upright, and
 * for any compass heading.
 */
export function pathFromOrientation(samples: readonly OrientationSample[]): PathPoint[] {
  if (samples.length === 0) return [];
  const c = canvasOf(samples[0]);
  return samples.map((s) => {
    const b = beamInWorld(s);
    const f = dot(b, c.ahead);
    return { x: Math.atan2(dot(b, c.right), f) * DEG, y: Math.atan2(dot(b, c.up), f) * DEG, t: s.t };
  });
}
