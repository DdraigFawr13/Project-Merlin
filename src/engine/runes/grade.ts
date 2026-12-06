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
    const drawn = strokesInFrame(strokes, k);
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
    if (outOfPlace >= 0) faults.push({ code: 'stroke-order', cost: g.order, segment: best[outOfPlace] });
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

    best.forEach((j, i) => {
      if (backwards[i]) faults.push({ code: 'stroke-direction', cost: g.direction, segment: j });
      const cost = shapeCost(meanDist(shapes[i], target[i]), g);
      if (cost > 0) faults.push({ code: 'stroke-shape', cost, segment: j });
    });
  }

  const slow = durationFault(durationMs, template.durationMs, g);
  if (slow) faults.push(slow);

  const lost = faults.reduce((s, f) => s + f.cost, 0);
  return { grade: Math.max(0, Math.min(100, 100 - lost)), faults };
}
