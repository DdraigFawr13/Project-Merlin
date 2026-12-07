// Heart and vessel (D-020, P3.S2): where the parts of one traced spell sit relative to each other.
// The player's own vessel sets the spell's frame: its bounding box is laid onto its template's,
// so the template's ring centre (50, 50) is where the heart belongs and the notches on the ring
// are where marks settle. Pure geometry: no clock, no randomness, no story state.
import type { Point, RuneTemplate } from './types.ts';

/** Maps the player's pixels into the vessel template's 0-100 box, and back. */
export interface VesselFrame {
  /** Template units per pixel. */
  k: number;
  /** A pixel point in template units. */
  toBox(p: Point): Point;
  /** A template point in pixels. */
  toPx(p: Point): Point;
}

interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function boxOf(strokes: readonly (readonly Point[])[]): Box {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const s of strokes)
    for (const p of s) {
      b.minX = Math.min(b.minX, p.x);
      b.minY = Math.min(b.minY, p.y);
      b.maxX = Math.max(b.maxX, p.x);
      b.maxY = Math.max(b.maxY, p.y);
    }
  return b;
}

const centre = (b: Box): Point => ({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
const side = (b: Box) => Math.max(b.maxX - b.minX, b.maxY - b.minY) || 1;

/** The frame a drawn vessel sets: its box laid onto the template's box, larger sides matched. */
export function vesselFrame(drawn: readonly (readonly Point[])[], template: RuneTemplate): VesselFrame {
  const [db, tb] = [boxOf(drawn), boxOf(template.strokes)];
  const k = side(tb) / side(db);
  const [dc, tc] = [centre(db), centre(tb)];
  return {
    k,
    toBox: (p) => ({ x: tc.x + (p.x - dc.x) * k, y: tc.y + (p.y - dc.y) * k }),
    toPx: (p) => ({ x: dc.x + (p.x - tc.x) / k, y: dc.y + (p.y - tc.y) / k }),
  };
}

/** Where a mark settles on the ring, in template units: power at 12 o'clock, a target at 3, any other at 9. */
export function notch(slot: string): Point {
  if (slot === 'power') return { x: 50, y: 10 };
  if (slot === 'target') return { x: 90, y: 50 };
  return { x: 10, y: 50 };
}

/** A mark's size on the ring, in template units (its larger side). */
export const MARK_SIZE = 22;

/**
 * Lay a mark's ink into its notch: scaled so its larger side is MARK_SIZE template units and
 * centred on the notch. Returns the transform in the mark's own pixels: move its centre to `to`,
 * scale by `scale`. `to` is in pixels when a frame is given, else in template units.
 */
export function settleMark(
  ink: readonly (readonly Point[])[],
  slot: string,
  frame?: VesselFrame,
): { from: Point; to: Point; scale: number } {
  const b = boxOf(ink);
  const at = notch(slot);
  const units = MARK_SIZE / side(b);
  return frame
    ? { from: centre(b), to: frame.toPx(at), scale: units / frame.k }
    : { from: centre(b), to: at, scale: units };
}
