// $Q point-cloud recogniser, written from the published algorithm: Vatavu, Anthony and
// Wobbrock, "$Q: A super-quick, articulation-invariant stroke-gesture recognizer for
// low-resource devices", MobileHCI 2018 (docs/DATA-SOURCES.md). Our own code, not a copy of the
// reference implementation. $Q ignores stroke order and direction by design; the grader checks
// those in its second pass (docs/CONCEPT.md "Casting and grading").
import { normalise, resampleStrokes, sqDist } from './geometry.ts';
import type { Point } from './types.ts';

/** Look-up table size: a LUT_SIZE x LUT_SIZE grid over [-1, 1] x [-1, 1]. */
const LUT_SIZE = 64;

export interface Cloud {
  points: Point[];
  /** For each grid cell, the index of the nearest cloud point (for $Q's lower bounds). */
  lut: Int32Array;
}

const cell = (v: number) => Math.min(LUT_SIZE - 1, Math.max(0, Math.floor(((v + 1) / 2) * LUT_SIZE)));

function buildLut(points: readonly Point[]): Int32Array {
  const lut = new Int32Array(LUT_SIZE * LUT_SIZE);
  for (let gy = 0; gy < LUT_SIZE; gy++) {
    for (let gx = 0; gx < LUT_SIZE; gx++) {
      const c = { x: ((gx + 0.5) / LUT_SIZE) * 2 - 1, y: ((gy + 0.5) / LUT_SIZE) * 2 - 1 };
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < points.length; i++) {
        const d = sqDist(c, points[i]);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      lut[gy * LUT_SIZE + gx] = best;
    }
  }
  return lut;
}

/** Resample to n points, scale to a unit box, centre on the centroid, and build the LUT. */
export function toCloud(strokes: readonly (readonly Point[])[], n: number): Cloud {
  const points = normalise(resampleStrokes(strokes, n));
  return { points, lut: buildLut(points) };
}

/**
 * Greedy weighted matching from `start` ($Q CloudDistance). Gives up and returns the partial
 * sum once it reaches `minSoFar` (early abandoning).
 */
function cloudDistance(a: Cloud, b: Cloud, start: number, minSoFar: number): number {
  const n = a.points.length;
  const unmatched = Array.from({ length: n }, (_, j) => j);
  let sum = 0;
  let i = start;
  let weight = n;
  do {
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < unmatched.length; k++) {
      const d = sqDist(a.points[i], b.points[unmatched[k]]);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    unmatched.splice(best, 1);
    sum += weight * bestD;
    if (sum >= minSoFar) return sum;
    weight--;
    i = (i + 1) % n;
  } while (i !== start);
  return sum;
}

/** Lower bounds on cloudDistance(a, b, start) for each start that is a multiple of step. */
function lowerBounds(a: Cloud, b: Cloud, step: number): number[] {
  const n = a.points.length;
  const sat = new Array<number>(n);
  let lb0 = 0;
  for (let i = 0; i < n; i++) {
    const p = a.points[i];
    const d = sqDist(p, b.points[b.lut[cell(p.y) * LUT_SIZE + cell(p.x)]]);
    sat[i] = i === 0 ? d : sat[i - 1] + d;
    lb0 += (n - i) * d;
  }
  const lb = [lb0];
  for (let i = step; i < n; i += step) lb.push(lb0 + i * sat[n - 1] - n * sat[i - 1]);
  return lb;
}

/** $Q CloudMatch: the smallest weighted matching distance, or a value >= minSoFar. */
function cloudMatch(c: Cloud, t: Cloud, minSoFar: number): number {
  const n = c.points.length;
  const step = Math.max(1, Math.floor(Math.sqrt(n)));
  const lb1 = lowerBounds(c, t, step);
  const lb2 = lowerBounds(t, c, step);
  for (let i = 0, j = 0; i < n; i += step, j++) {
    if (lb1[j] < minSoFar) minSoFar = Math.min(minSoFar, cloudDistance(c, t, i, minSoFar));
    if (lb2[j] < minSoFar) minSoFar = Math.min(minSoFar, cloudDistance(t, c, i, minSoFar));
  }
  return minSoFar;
}

export interface Match {
  /** Index of the template, or -1 when there are none. */
  index: number;
  /** Mean squared distance per point (the weighted sum divided by the weights). */
  distance: number;
  runnerUp: number;
}

/** The closest template to `candidate`, and the runner-up. Ties go to the earlier template. */
export function classify(candidate: Cloud, templates: readonly Cloud[]): Match {
  const n = candidate.points.length;
  const weights = (n * (n + 1)) / 2;
  let best = -1;
  let bestD = Infinity;
  let second = -1;
  let secondD = Infinity;
  for (let k = 0; k < templates.length; k++) {
    if (templates[k].points.length !== n) throw new Error('runes: cloud sizes differ');
    // Search against the runner-up bound so the runner-up distance is exact enough to rank.
    const d = cloudMatch(candidate, templates[k], secondD);
    if (d < bestD) {
      second = best;
      secondD = bestD;
      best = k;
      bestD = d;
    } else if (d < secondD) {
      second = k;
      secondD = d;
    }
  }
  return { index: best, distance: bestD / weights, runnerUp: second };
}
