// Replay: lay the ideal rune over the player's own trace, in the trace's own place and size, and
// mark the stroke the named fault is about (CONCEPT "Mentor design"). Pure geometry: the UI plays
// it back over time; nothing here reads a clock.
import type { Fault } from '../engine/casting/types.ts';
import type { Point, RuneTemplate, RuneTrace } from '../engine/runes/types.ts';

export interface ReplayStroke {
  points: { x: number; y: number; t: number }[];
}

export interface IdealStroke {
  points: Point[];
  /** True for the template stroke the named fault is about. */
  marked: boolean;
}

export interface Replay {
  /** SVG viewBox around trace and ideal, with padding: [x, y, width, height]. */
  box: [number, number, number, number];
  ideal: IdealStroke[];
  /** The player's strokes, times from the first touch (ms). */
  drawn: ReplayStroke[];
  /** First touch to last lift (ms). */
  durationMs: number;
  /** True when the fault is about the whole rune (count, slant, timing), so nothing is marked. */
  whole: boolean;
  /** The rune ring around the ideal, in the same place and scale: the template box's centre and radius (D-017). */
  ring: { cx: number; cy: number; r: number };
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function bounds(pts: readonly Point[]): Bounds {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of pts) {
    b.minX = Math.min(b.minX, p.x);
    b.minY = Math.min(b.minY, p.y);
    b.maxX = Math.max(b.maxX, p.x);
    b.maxY = Math.max(b.maxY, p.y);
  }
  return b;
}

/**
 * Build a replay. The ideal is scaled so its larger side matches the trace's larger side and
 * centred on the trace's bounding box, so the two overlay without the player having to line up.
 */
export function buildReplay(trace: RuneTrace, template: RuneTemplate, fault: Fault | null): Replay {
  const strokes = trace.strokes.filter((s) => s.length > 0);
  const all = strokes.flat();
  if (all.length === 0) throw new Error('replay: empty trace');
  const t0 = all[0].t;
  const drawn = strokes.map((s) => ({ points: s.map((p) => ({ x: p.x, y: p.y, t: p.t - t0 })) }));
  const last = strokes[strokes.length - 1];
  const durationMs = last[last.length - 1].t - t0;

  const tb = bounds(all);
  const ib = bounds(template.strokes.flat());
  const tSize = Math.max(tb.maxX - tb.minX, tb.maxY - tb.minY) || 1;
  const iSize = Math.max(ib.maxX - ib.minX, ib.maxY - ib.minY) || 1;
  const k = tSize / iSize;
  const tcx = (tb.minX + tb.maxX) / 2;
  const tcy = (tb.minY + tb.maxY) / 2;
  const icx = (ib.minX + ib.maxX) / 2;
  const icy = (ib.minY + ib.maxY) / 2;
  const marked = fault?.segment;
  const ideal = template.strokes.map((s, j) => ({
    points: s.map((p) => ({ x: tcx + (p.x - icx) * k, y: tcy + (p.y - icy) * k })),
    marked: marked === j,
  }));

  // The ring is the template's 0-100 box circle, carried into the trace's place and size.
  const ring = { cx: tcx + (50 - icx) * k, cy: tcy + (50 - icy) * k, r: 50 * k };
  const ob = bounds([
    ...all,
    ...ideal.flatMap((s) => s.points),
    { x: ring.cx - ring.r, y: ring.cy - ring.r },
    { x: ring.cx + ring.r, y: ring.cy + ring.r },
  ]);
  const pad = Math.max(ob.maxX - ob.minX, ob.maxY - ob.minY) * 0.04 + 8;
  const box: Replay['box'] = [
    ob.minX - pad,
    ob.minY - pad,
    ob.maxX - ob.minX + 2 * pad,
    ob.maxY - ob.minY + 2 * pad,
  ];
  return { box, ideal, drawn, durationMs, whole: fault !== null && marked === undefined, ring };
}

/** The player's strokes as drawn up to `ms` after the first touch, for playback. */
export function drawnUpTo(replay: Replay, ms: number): Point[][] {
  return replay.drawn
    .map((s) => s.points.filter((p) => p.t <= ms).map((p) => ({ x: p.x, y: p.y })))
    .filter((s) => s.length > 0);
}

/** SVG path data for a polyline. */
export function pathData(pts: readonly Point[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
}
