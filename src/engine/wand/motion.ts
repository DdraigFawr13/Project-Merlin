// Turn motion sensor samples into the wand tip's path (P4.S2). The phone is a laser pointer: its
// beam runs out between the top edge and the back, so the same maths serves a phone held flat like
// a wand (screen up, top ahead) and one held upright (screen to the player). Turning about the
// world's up axis moves the beam left or right; tipping about the beam's own sideways axis moves it
// up or down. Gyroscope only: over a two-second swing its drift is far below a degree.
import type { MotionSample, PathPoint, Vec3 } from './types.ts';

const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const len = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
const unit = (a: Vec3): Vec3 => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/** The beam, in the phone's frame: halfway between the top edge and the back. */
const BEAM: Vec3 = unit({ x: 0, y: 1, z: -1 });
const DEG = Math.PI / 180;

/**
 * Which way is up, in the phone's frame, from accelerationIncludingGravity at rest. Platforms
 * disagree on its sign, so up is taken as the side the screen or the top edge faces: no one swings
 * a wand with the phone upside down.
 */
export function upFromGravity(g: Vec3): Vec3 {
  const u = unit(g);
  return u.y + u.z < 0 ? { x: -u.x, y: -u.y, z: -u.z } : u;
}

/**
 * The tip's path in degrees, x right and y up, starting at 0,0. `up` is the world's up in the
 * phone's frame when the swing began; it is carried along as the phone turns.
 */
export function pathFromMotion(samples: readonly MotionSample[], up: Vec3): PathPoint[] {
  if (samples.length === 0) return [];
  let u = unit(up);
  let x = 0;
  let y = 0;
  const out: PathPoint[] = [{ x, y, t: samples[0].t }];
  for (let i = 1; i < samples.length; i++) {
    const dt = Math.max(0, Math.min(0.1, (samples[i].t - samples[i - 1].t) / 1000));
    const r = samples[i].rate;
    const w: Vec3 = { x: r.beta, y: r.gamma, z: r.alpha }; // degrees per second
    let side = cross(BEAM, u);
    if (len(side) < 0.2) side = { x: 1, y: 0, z: 0 };
    side = unit(side);
    x -= dot(w, u) * dt;
    y += dot(w, side) * dt;
    out.push({ x, y, t: samples[i].t });
    // Up is fixed in the world, so in the turning phone it turns the other way: du = -w x u dt.
    const turn = cross(w, u);
    u = unit({ x: u.x - turn.x * DEG * dt, y: u.y - turn.y * DEG * dt, z: u.z - turn.z * DEG * dt });
  }
  return out;
}
