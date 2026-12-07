// Second pass: grade a recognised rune stroke by stroke against its template (shape, order,
// direction, duration). Rule-based and deterministic, so the same trace always gets the same
// faults (AGENTS.md "Project rules"). Fault costs are data (src/data/runes.json, D-011).
import type { FaultInput } from '../casting/types.ts';
import { normalise, resamplePath, resampleStrokes, sqDist } from './geometry.ts';
import type { GradingConfig, Point, RuneTemplate } from './types.ts';

/** Mean distance between two equal-length point lists, pairwise in order. */
function meanDist(a: readonly Point[], b: readonly Point[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.sqrt(sqDist(a[i], b[i]));
  return s / a.length;
}

function permutations(n: number): number[][] {
  if (n === 0) return [[]];
  // Identity first, so an equally good match keeps the drawn order.
  return permutations(n - 1).flatMap((p) =>
    Array.from({ length: n }, (_, k) => [...p.slice(0, n - 1 - k), n - 1, ...p.slice(n - 1 - k)]),
  );
}

/** Each stroke in a shared frame: unit size, centred on the rune's centroid. */
function strokesInFrame(strokes: readonly (readonly Point[])[], k: number): Point[][] {
  const frame = resampleStrokes(strokes, 64);
  return strokes.map((s) => normalise(resamplePath(s, k), frame));
}

function median(v: number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Beyond this many degrees a tilt is not a slant but a different shape; shape grading takes it. */
const SLANT_LIMIT = 30;

const shapeCost = (d: number, g: GradingConfig) =>
  Math.min(g.shapeMaxPerStroke, Math.max(0, Math.round((d - g.shapeTolerance) * g.shapePerUnit)));

/** Points across the whole rune, and neighbours each side, when measuring wobble: spacing is
 *  even across strokes, so a long stroke is measured as finely as a short one. */
const WOBBLE_POINTS = 120;
const WOBBLE_SPAN = 8;

const pathLength = (s: readonly Point[]) => s.slice(1).reduce((d, p, i) => d + Math.sqrt(sqDist(p, s[i])), 0);

/** Strokes in the shared frame, each resampled with points in proportion to its length. */
function evenlyInFrame(strokes: readonly (readonly Point[])[]): Point[][] {
  const frame = resampleStrokes(strokes, 64);
  const lengths = strokes.map(pathLength);
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  return strokes.map((s, i) =>
    normalise(
      resamplePath(s, Math.max(2 * WOBBLE_SPAN + 2, Math.round((WOBBLE_POINTS * lengths[i]) / total))),
      frame,
    ),
  );
}

/** Each point's offset from the average of its neighbours within `span`, at the ends clipped. */
function offsets(s: readonly Point[], span: number): Point[] {
  return s.map((p, i) => {
    const [lo, hi] = [Math.max(0, i - span), Math.min(s.length - 1, i + span)];
    let [x, y] = [0, 0];
    for (let k = lo; k <= hi; k++) {
      x += s[k].x;
      y += s[k].y;
    }
    const m = hi - lo + 1;
    return { x: p.x - x / m, y: p.y - y / m };
  });
}

/**
 * How much a stroke shakes (P2.S4). Each point's offset from its neighbours' average holds both
 * the stroke's bend and its shake; the bend changes slowly along the stroke, so taking the
 * offsets' own local average away leaves the shake. The mean size of what is left is the wobble:
 * near 0 for a smooth line or a smooth curve, high for a tremor. Shape grading takes the bends.
 */
function wobble(s: readonly Point[]): number {
  if (s.length < 2 * WOBBLE_SPAN + 1) return 0;
  const d = offsets(s, WOBBLE_SPAN);
  const rest = offsets(d, WOBBLE_SPAN);
  let sum = 0;
  for (let i = WOBBLE_SPAN; i < s.length - WOBBLE_SPAN; i++) sum += Math.hypot(rest[i].x, rest[i].y);
  return sum / (s.length - 2 * WOBBLE_SPAN);
}

function durationFault(ms: number, [min, max]: readonly [number, number], g: GradingConfig) {
  if (ms < min) {
    const cost = Math.round(((min - ms) / min) * g.durationMax);
    return cost > 0 ? { code: 'too-fast', cost } : null;
  }
  if (ms > max) {
    const cost = Math.round(Math.min(1, (ms - max) / max) * g.durationMax);
    return cost > 0 ? { code: 'too-slow', cost } : null;
  }
  return null;
}

export interface Graded {
  grade: number;
  faults: FaultInput[];
}

/**
 * Grade strokes (in drawing order) against a template. `durationMs` runs from first touch to
 * last lift. `cloudDistance` is the recogniser's $Q mean squared distance, used for shape when the
 * stroke count is wrong and strokes cannot be paired.
 */
export function gradeStrokes(
  strokes: readonly (readonly Point[])[],
  durationMs: number,
  cloudDistance: number,
  template: RuneTemplate,
  g: GradingConfig,
): Graded {
  const faults: FaultInput[] = [];

  if (strokes.length !== template.strokes.length) {
    faults.push({ code: 'stroke-count', cost: g.strokeCount });
    const cost = shapeCost(Math.sqrt(cloudDistance), g);
    if (cost > 0) faults.push({ code: 'stroke-shape', cost });
  } else {
    const k = g.strokePoints;
    // A closed vessel left open is shaped as if closed with a straight line: the gap is graded
    // once, as vessel-open, not again as a stretched shape (D-020).
    const drawn = strokesInFrame(template.closed ? strokes.map((s) => [...s, s[0]]) : strokes, k);
    const ideal = strokesInFrame(template.strokes, k);
    const reversedIdeal = ideal.map((s) => [...s].reverse());
    // For each drawn stroke i and template stroke j: distance forwards and backwards.
    const fwd = drawn.map((s) => ideal.map((t) => meanDist(s, t)));
    const rev = drawn.map((s) => reversedIdeal.map((t) => meanDist(s, t)));
    const pair = (i: number, j: number) => Math.min(fwd[i][j], rev[i][j]);

    let best: number[] = [];
    let bestCost = Infinity;
    for (const p of permutations(drawn.length)) {
      const c = p.reduce((s, j, i) => s + pair(i, j), 0);
      if (c < bestCost - 1e-9) {
        bestCost = c;
        best = p;
      }
    }

    const outOfPlace = best.findIndex((j, i) => j !== i);
    if (outOfPlace >= 0)
      faults.push({ code: 'stroke-order', cost: g.order, segment: best[outOfPlace], drawn: outOfPlace });
    const backwards = best.map((j, i) => rev[i][j] < fwd[i][j]);
    const target = best.map((j, i) => (backwards[i] ? reversedIdeal[j] : ideal[j]));

    // Slant: the rotation that best lays the drawn rune onto the ideal. Graded on its own so a
    // neat but tilted rune is told it leans, not that every stroke is misshapen. A rune that
    // looks the same turned (slant: false, a circle) is turned back without a fault.
    let shapes = drawn;
    {
      let dot = 0;
      let cross = 0;
      drawn.forEach((s, i) =>
        s.forEach((p, k) => {
          const q = target[i][k];
          dot += p.x * q.x + p.y * q.y;
          cross += p.x * q.y - p.y * q.x;
        }),
      );
      const theta = Math.atan2(cross, dot);
      const degrees = Math.abs((theta * 180) / Math.PI);
      if (degrees <= SLANT_LIMIT) {
        const cost = Math.min(
          g.slantMax,
          Math.max(0, Math.round((degrees - g.slantTolerance) * g.slantPerDegree)),
        );
        if (cost > 0 && template.slant !== false) faults.push({ code: 'slant', cost });
        const [c, sn] = [Math.cos(theta), Math.sin(theta)];
        shapes = drawn.map((s) => s.map((p) => ({ x: p.x * c - p.y * sn, y: p.x * sn + p.y * c })));
      }
    }

    // Proportion: forgive a rune drawn a little wider or taller than the pattern, up to the
    // tolerance, so a careful hand is graded on the shape of its strokes, not on its aspect (P2.S4).
    {
      let [pxq, pxx, pyq, pyy] = [0, 0, 0, 0];
      shapes.forEach((s, i) =>
        s.forEach((p, k) => {
          pxq += p.x * target[i][k].x;
          pxx += p.x * p.x;
          pyq += p.y * target[i][k].y;
          pyy += p.y * p.y;
        }),
      );
      const t = g.proportionTolerance;
      const clamp = (v: number) => Math.min(1 + t, Math.max(1 - t, Number.isFinite(v) ? v : 1));
      const [sx, sy] = [clamp(pxx ? pxq / pxx : 1), clamp(pyy ? pyq / pyy : 1)];
      shapes = shapes.map((s) => s.map((p) => ({ x: p.x * sx, y: p.y * sy })));
    }

    // Re-centre on the median point offset: the whole-rune frame moves when one stroke is misdrawn,
    // and without this a well-drawn neighbour would be charged for that stroke's error (D-017).
    {
      const dx: number[] = [];
      const dy: number[] = [];
      shapes.forEach((s, i) =>
        s.forEach((p, k) => {
          dx.push(p.x - target[i][k].x);
          dy.push(p.y - target[i][k].y);
        }),
      );
      const [mx, my] = [median(dx), median(dy)];
      shapes = shapes.map((s) => s.map((p) => ({ x: p.x - mx, y: p.y - my })));
    }

    // Wobble beyond what the pattern's own bends and corners score on the same measure.
    const shaky = evenlyInFrame(strokes);
    const smooth = evenlyInFrame(template.strokes).map(wobble);
    best.forEach((j, i) => {
      if (backwards[i]) faults.push({ code: 'stroke-direction', cost: g.direction, segment: j, drawn: i });
      const cost = shapeCost(meanDist(shapes[i], target[i]), g);
      if (cost > 0) faults.push({ code: 'stroke-shape', cost, segment: j, drawn: i });
      const shake = Math.min(
        g.wobbleMaxPerStroke,
        Math.max(0, Math.round((wobble(shaky[i]) - smooth[j] - g.wobbleTolerance) * g.wobblePerUnit)),
      );
      if (shake > 0) faults.push({ code: 'stroke-wobble', cost: shake, segment: j, drawn: i });
      // A closed vessel left open: the gap from start to end, beyond the tolerance (D-020).
      if (template.closed) {
        const s = strokes[i];
        const gap = Math.sqrt(sqDist(s[0], s[s.length - 1])) / (pathLength(s) || 1);
        const open = Math.min(
          g.vesselGapMax,
          Math.max(0, Math.round((gap - g.vesselGapTolerance) * g.vesselGapPerUnit)),
        );
        if (open > 0) faults.push({ code: 'vessel-open', cost: open, segment: j, drawn: i });
      }
    });
  }

  const slow = durationFault(durationMs, template.durationMs, g);
  if (slow) faults.push(slow);

  const lost = faults.reduce((s, f) => s + f.cost, 0);
  return { grade: Math.max(0, Math.min(100, 100 - lost)), faults };
}
