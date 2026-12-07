// Replay: lay the ideal rune over the player's own trace, in the trace's own place and size, and
// mark the stroke the named fault is about (CONCEPT "Mentor design"). Pure geometry: the UI plays
// it back over time; nothing here reads a clock.
import type { Fault } from '../engine/casting/types.ts';
import type { Point, RuneTemplate, RuneTrace } from '../engine/runes/types.ts';
import { markAt } from './guide.ts';
import { say } from './say.ts';
import type { MentorData } from './types.ts';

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
  /** Lost points marked on the player's own ink (D-020), largest first. */
  marks: InkMark[];
}

/** Points lost on one of the player's strokes, or on the whole rune, with Maren's line for each fault. */
export interface InkMark {
  /** The player's stroke the faults were found in; null for a fault about the whole rune. */
  drawn: number | null;
  /** Where the badge sits, in the trace's own coordinates. */
  x: number;
  y: number;
  /** Points lost here, summed. */
  cost: number;
  /** True when it holds the fault Maren names. */
  named: boolean;
  faults: { code: string; cost: number; text: string }[];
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
export function buildReplay(
  trace: RuneTrace,
  template: RuneTemplate,
  fault: Fault | null,
  /** Every fault of this rune, for the marks on the ink; left out, no marks. */
  faults: readonly Fault[] = [],
  data?: MentorData,
): Replay {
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
  const marks = data ? inkMarks(drawn, template, faults, fault, tb, data) : [];
  return { box, ideal, drawn, durationMs, whole: fault !== null && marked === undefined, ring, marks };
}

/**
 * Group faults by the player's stroke they were found in. A stroke's badge sits halfway along
 * it; faults about the whole rune (count, slant, timing, a half-learnt word) share one badge just
 * off the rune's top right corner.
 */
function inkMarks(
  drawn: readonly ReplayStroke[],
  template: RuneTemplate,
  faults: readonly Fault[],
  named: Fault | null,
  b: Bounds,
  data: MentorData,
): InkMark[] {
  const groups = new Map<number | null, Fault[]>();
  for (const f of faults) {
    const k = f.drawn !== undefined && f.drawn < drawn.length ? f.drawn : null;
    groups.set(k, [...(groups.get(k) ?? []), f]);
  }
  const length = (pts: readonly Point[]) =>
    pts.slice(1).reduce((d, p, i) => d + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
  return [...groups]
    .map(([k, fs]) => {
      const at = k === null ? { x: b.maxX, y: b.minY } : markAt(drawn[k].points, length(drawn[k].points) / 2);
      return {
        drawn: k,
        x: at.x,
        y: at.y,
        cost: fs.reduce((s, f) => s + f.cost, 0),
        named: named !== null && fs.includes(named),
        faults: fs.map((f) => ({
          code: f.code,
          cost: f.cost,
          text: say({ template, fault: f, drawnStrokes: drawn.length }, data).text,
        })),
      };
    })
    .sort((a, c) => c.cost - a.cost || (a.drawn ?? -1) - (c.drawn ?? -1));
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

/**
 * SVG path data that draws a rune's polyline as a smooth curve (P2.S4): gentle bends become
 * Catmull-Rom curves through every point, while a sharp turn (over `cornerDeg`, such as a
 * crown's peak or a drop's tip) stays a corner. A closed loop that meets itself smoothly is
 * drawn without a seam. The curve passes through every template point, so what is drawn is
 * what is graded.
 */
export function smoothPath(pts: readonly Point[], cornerDeg = 45): string {
  const n = pts.length;
  if (n < 3) return pathData(pts);
  const f = (v: number) => v.toFixed(1);
  const closed = Math.hypot(pts[0].x - pts[n - 1].x, pts[0].y - pts[n - 1].y) < 1e-6;
  const turn = (a: Point, b: Point, c: Point) => {
    const t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    return Math.abs((Math.atan2(Math.sin(t), Math.cos(t)) * 180) / Math.PI);
  };
  // A point is a corner when the line turns sharply there; the ends of an open line are corners.
  const corner = pts.map((p, i) => {
    if (i === 0 || i === n - 1) return !closed || turn(pts[n - 2], pts[0], pts[1]) > cornerDeg;
    return turn(pts[i - 1], p, pts[i + 1]) > cornerDeg;
  });
  // Neighbours for tangents: across a corner, the point itself (a one-sided tangent).
  const prev = (i: number) => (corner[i] ? pts[i] : i === 0 ? pts[n - 2] : pts[i - 1]);
  const next = (i: number) => (corner[i] ? pts[i] : i === n - 1 ? pts[1] : pts[i + 1]);
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const [p, q] = [prev(i), next(i + 1)];
    const c1 = { x: a.x + (b.x - p.x) / 6, y: a.y + (b.y - p.y) / 6 };
    const c2 = { x: b.x - (q.x - a.x) / 6, y: b.y - (q.y - a.y) / 6 };
    d += `C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(b.x)} ${f(b.y)}`;
  }
  return d;
}
