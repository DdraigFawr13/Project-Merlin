// Shared path geometry for the recogniser and the grader.
import type { Point } from './types.ts';

export const sqDist = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function pathLength(pts: readonly Point[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.sqrt(sqDist(pts[i - 1], pts[i]));
  return d;
}

/** Resample one polyline to n evenly spaced points (n >= 2). A zero-length path gives n copies. */
export function resamplePath(pts: readonly Point[], n: number): Point[] {
  const first = pts[0];
  if (!first) throw new Error('runes: empty stroke');
  const total = pathLength(pts);
  if (total === 0 || pts.length === 1) return Array.from({ length: n }, () => ({ x: first.x, y: first.y }));
  const step = total / (n - 1);
  const src: Point[] = pts.map((p) => ({ x: p.x, y: p.y }));
  const out: Point[] = [src[0]];
  let acc = 0;
  for (let i = 1; i < src.length && out.length < n; i++) {
    const a = src[i - 1];
    const b = src[i];
    const d = Math.sqrt(sqDist(a, b));
    if (d > 0 && acc + d >= step) {
      const f = (step - acc) / d;
      const q = { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y) };
      out.push(q);
      src.splice(i, 0, q); // q starts the next segment
      acc = 0;
    } else acc += d;
  }
  const last = pts[pts.length - 1];
  while (out.length < n) out.push({ x: last.x, y: last.y });
  return out;
}

/**
 * Resample strokes into one cloud of n points shared across strokes by length, the way $Q does.
 * Each stroke gets at least two points so a short stroke still counts.
 */
export function resampleStrokes(strokes: readonly (readonly Point[])[], n: number): Point[] {
  const lengths = strokes.map(pathLength);
  const total = lengths.reduce((s, l) => s + l, 0);
  const counts = lengths.map((l) =>
    Math.max(2, Math.round(total > 0 ? (n * l) / total : n / strokes.length)),
  );
  // Trim or pad the longest strokes so the cloud has exactly n points.
  let diff = counts.reduce((s, c) => s + c, 0) - n;
  const byLength = lengths.map((l, i) => [l, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; diff !== 0; k = (k + 1) % byLength.length) {
    const i = byLength[k][1];
    if (diff > 0 && counts[i] > 2) {
      counts[i]--;
      diff--;
    } else if (diff < 0) {
      counts[i]++;
      diff++;
    } else if (byLength.every(([, j]) => counts[j] <= 2)) break;
  }
  return strokes.flatMap((s, i) => resamplePath(s, counts[i]));
}

/**
 * Scale uniformly so the larger side of the bounding box is 1, then centre on the centroid.
 * Uses the bounding box and centroid of `frame` (default: the points themselves), so strokes
 * can be normalised in one shared frame.
 */
export function normalise(pts: readonly Point[], frame: readonly Point[] = pts): Point[] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of frame) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const size = Math.max(maxX - minX, maxY - minY) || 1;
  let cx = 0;
  let cy = 0;
  for (const p of frame) {
    cx += p.x;
    cy += p.y;
  }
  cx /= frame.length;
  cy /= frame.length;
  return pts.map((p) => ({ x: (p.x - cx) / size, y: (p.y - cy) / size }));
}
