// Rune guide (P2.S1): how to draw a rune, shown as geometry the UI can paint. Each stroke gets
// its number in a badge at its start, arrowheads along it in the drawing direction and one at its
// end. Pure geometry in the template's own units; nothing here reads a clock (GAME-01).
import type { Point } from '../engine/runes/types.ts';

/** A point with the drawing direction there, in degrees (0 = rightwards, 90 = down, y down). */
export interface GuideMark {
  x: number;
  y: number;
  angle: number;
}

export interface GuideStroke {
  points: Point[];
  /** Where the stroke's number sits: its start, pushed along the stroke if another badge is there. */
  badge: Point;
  /** Arrowheads along the stroke, pointing the way it is drawn. */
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

/**
 * Build the guide for a rune's strokes, in drawing order. `size` is the rune's box size in the
 * points' units (100 for templates), so spacing scales with the drawing.
 */
export function buildGuide(strokes: readonly (readonly Point[])[], size = 100): GuideStroke[] {
  const gap = size * 0.2; // badges closer than this would overlap
  const badges: Point[] = [];
  return strokes.map((s) => {
    const pts = s.map((p) => ({ x: p.x, y: p.y }));
    const len = lengthOf(pts);
    // Push this stroke's badge along it until it is clear of earlier badges.
    let at = 0;
    let badge = markAt(pts, at);
    while (badges.some((b) => Math.hypot(b.x - badge.x, b.y - badge.y) < gap) && at < len * 0.5) {
      at += gap / 2;
      badge = markAt(pts, at);
    }
    badges.push({ x: badge.x, y: badge.y });
    // One arrow per 0.45 of the box along the stroke, at least one, spread evenly.
    const n = Math.max(1, Math.round(len / (size * 0.45)));
    const arrows = Array.from({ length: n }, (_, i) => markAt(pts, (len * (i + 1)) / (n + 1)));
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
