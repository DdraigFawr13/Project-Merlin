// Rune guide (P2.S1, cleaned up in P2.S3): how to draw a rune, shown as geometry the UI can paint.
// Each stroke gets its number just outside its start, one arrowhead halfway along in the drawing
// direction and one at its end. Pure geometry in the template's own units; nothing here reads a clock (GAME-01).
import type { Point } from '../engine/runes/types.ts';

/** A point with the drawing direction there, in degrees (0 = rightwards, 90 = down, y down). */
export interface GuideMark {
  x: number;
  y: number;
  angle: number;
}

export interface GuideStroke {
  points: Point[];
  /** Where the stroke's number sits: just outside its start, clear of lines and other numbers. */
  badge: Point;
  /** The arrowhead halfway along (none on a short stroke), pointing the way it is drawn. */
  arrows: GuideMark[];
  /** The arrowhead at the stroke's end. */
  end: GuideMark;
}

const deg = (a: Point, b: Point) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

function lengthOf(pts: readonly Point[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return d;
}

/** The point and direction at a distance along a polyline. */
export function markAt(pts: readonly Point[], dist: number): GuideMark {
  let left = Math.max(0, dist);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (seg === 0) continue;
    if (left <= seg || i === pts.length - 1) {
      const f = Math.min(1, left / seg);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: deg(a, b) };
    }
    left -= seg;
  }
  const p = pts[0];
  return { x: p.x, y: p.y, angle: 0 };
}

/** Distance from a point to a polyline. */
function distTo(p: Point, pts: readonly Point[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[Math.min(i + 1, pts.length - 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t)));
  }
  return best;
}

/**
 * Build the guide for a rune's strokes, in drawing order. `size` is the rune's box size in the
 * points' units (100 for templates), so spacing scales with the drawing.
 *
 * P2.S3 (cleaner guides): each number sits just outside its stroke's start, on the side facing
 * away from the glyph and clear of every line and earlier number; each stroke gets one arrow
 * halfway along (none if the stroke is short) and one at its end.
 */
export function buildGuide(strokes: readonly (readonly Point[])[], size = 100): GuideStroke[] {
  const off = size * 0.12; // badge centre to stroke start
  const clear = size * 0.075; // badge radius plus a little air
  const all = strokes.map((s) => s.map((p) => ({ x: p.x, y: p.y })));
  const flat = all.flat();
  const centre = flat.length
    ? {
        x: flat.reduce((t, p) => t + p.x, 0) / flat.length,
        y: flat.reduce((t, p) => t + p.y, 0) / flat.length,
      }
    : { x: 0, y: 0 };
  const badges: Point[] = [];
  return all.map((pts) => {
    const len = lengthOf(pts);
    const start = pts[0];
    // Preferred direction: away from the glyph's centre; if the start is at the centre,
    // backwards from the way the stroke sets off.
    let away = Math.atan2(start.y - centre.y, start.x - centre.x);
    if (Math.hypot(start.x - centre.x, start.y - centre.y) < size * 0.05) {
      away = (markAt(pts, 0).angle * Math.PI) / 180 + Math.PI;
    }
    // Try 24 directions round the start; keep the clear one closest to `away`, else the clearest.
    let best: { p: Point; ok: boolean; turn: number; room: number } | undefined;
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12;
      const p = { x: start.x + Math.cos(a) * off, y: start.y + Math.sin(a) * off };
      const room = Math.min(
        ...all.map((s) => distTo(p, s)),
        ...badges.map((b) => Math.hypot(b.x - p.x, b.y - p.y) - size * 0.105),
      );
      const ok = room >= clear;
      const turn = Math.abs(Math.atan2(Math.sin(a - away), Math.cos(a - away)));
      if (
        !best ||
        (ok && !best.ok) ||
        (ok && best.ok && turn < best.turn) ||
        (!ok && !best.ok && room > best.room)
      ) {
        best = { p, ok, turn, room };
      }
    }
    const badge = best!.p;
    badges.push(badge);
    const arrows = len >= size * 0.3 ? [markAt(pts, len / 2)] : [];
    const tail = pts.length > 1 ? pts[pts.length - 2] : pts[0];
    const last = pts[pts.length - 1];
    return {
      points: pts,
      badge: { x: badge.x, y: badge.y },
      arrows,
      end: { x: last.x, y: last.y, angle: deg(tail, last) },
    };
  });
}
