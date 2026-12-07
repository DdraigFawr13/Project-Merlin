// Read a wand swing (P4.S2): recognise the motion by dynamic time warping (DTW; Sakoe and Chiba,
// IEEE TASSP 1978, our own implementation) against every
// gesture, then grade it: path deviation per phase of the warping path, shake around the
// smoothed path, swing size and time (CONCEPT "Casting and grading", Wand row). Hands the casting
// engine a word with a grade and faults, like the rune reader. Pure: no clock, no randomness.
import type { FaultInput } from '../casting/types.ts';
import type { Gesture, PathPoint, WandReading, WandSet } from './types.ts';

type XY = { x: number; y: number };

/** Resample a path to n points evenly spaced along its length. */
export function resample(path: readonly XY[], n: number): XY[] {
  if (path.length === 0) return [];
  const steps: number[] = [0];
  for (let i = 1; i < path.length; i++)
    steps.push(steps[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  const total = steps[steps.length - 1];
  if (total === 0) return Array.from({ length: n }, () => ({ ...path[0] }));
  const out: XY[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (total * k) / (n - 1);
    while (j < path.length - 1 && steps[j] < d) j++;
    const span = steps[j] - steps[j - 1] || 1;
    const f = Math.min(1, Math.max(0, (d - steps[j - 1]) / span));
    out.push({
      x: path[j - 1].x + f * (path[j].x - path[j - 1].x),
      y: path[j - 1].y + f * (path[j].y - path[j - 1].y),
    });
  }
  return out;
}

interface Box {
  cx: number;
  cy: number;
  size: number;
}
function box(path: readonly XY[]): Box {
  const xs = path.map((p) => p.x);
  const ys = path.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, size: Math.max(x1 - x0, y1 - y0) };
}
/** Scale a path so its larger side is 1, centred on 0,0: size and position stop mattering. */
function fit(path: readonly XY[]): XY[] {
  const b = box(path);
  const s = b.size || 1;
  return path.map((p) => ({ x: (p.x - b.cx) / s, y: (p.y - b.cy) / s }));
}

/** DTW with a Sakoe-Chiba band. Returns the mean point distance along the best warping path and the path. */
export function dtw(
  a: readonly XY[],
  b: readonly XY[],
  band: number,
): { mean: number; pairs: [number, number][] } {
  const n = a.length;
  const m = b.length;
  const w = Math.max(Math.ceil(band * Math.max(n, m)), Math.abs(n - m));
  const cost: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(Infinity));
  const steps: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = Math.max(0, i - w); j < Math.min(m, i + w + 1); j++) {
      const d = Math.hypot(a[i].x - b[j].x, a[i].y - b[j].y);
      if (i === 0 && j === 0) {
        cost[i][j] = d;
        steps[i][j] = 1;
        continue;
      }
      let best = Infinity;
      let len = 0;
      for (const [pi, pj] of [
        [i - 1, j - 1],
        [i - 1, j],
        [i, j - 1],
      ]) {
        if (pi < 0 || pj < 0) continue;
        if (cost[pi][pj] < best) {
          best = cost[pi][pj];
          len = steps[pi][pj];
        }
      }
      cost[i][j] = best + d;
      steps[i][j] = len + 1;
    }
  }
  const pairs: [number, number][] = [];
  let i = n - 1;
  let j = m - 1;
  pairs.push([i, j]);
  while (i > 0 || j > 0) {
    const options: [number, number][] = [
      [i - 1, j - 1],
      [i - 1, j],
      [i, j - 1],
    ];
    let next: [number, number] = [0, 0];
    let best = Infinity;
    for (const [pi, pj] of options) {
      if (pi < 0 || pj < 0) continue;
      if (cost[pi][pj] < best) {
        best = cost[pi][pj];
        next = [pi, pj];
      }
    }
    [i, j] = next;
    pairs.push([i, j]);
  }
  pairs.reverse();
  return { mean: cost[n - 1][m - 1] / steps[n - 1][m - 1], pairs };
}

/**
 * Shake: how far each point sits from the midpoint of its neighbours, as a share of the swing.
 * Over one sample a smooth curve barely bends, so this catches tremor and not the gesture's own
 * curves.
 */
export function shake(path: readonly XY[], size: number): number {
  if (path.length < 3 || size === 0) return 0;
  let sum = 0;
  for (let i = 1; i < path.length - 1; i++)
    sum += Math.hypot(
      path[i].x - (path[i - 1].x + path[i + 1].x) / 2,
      path[i].y - (path[i - 1].y + path[i + 1].y) / 2,
    );
  return sum / (path.length - 2) / size;
}

export interface WandReader {
  readonly set: WandSet;
  read(path: readonly PathPoint[]): WandReading;
}

const clampCost = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v)));

export function createWandReader(set: WandSet): WandReader {
  const n = set.recognise.points;
  const templates = set.gestures.map((g) =>
    fit(
      resample(
        g.points.map(([x, y]) => ({ x, y })),
        n,
      ),
    ),
  );
  return {
    set,
    read(path) {
      const none: WandReading = {
        word: null,
        distance: Infinity,
        spanDeg: 0,
        cast: null,
        faults: [],
        trail: [],
        phaseDeviation: [0, 0, 0],
      };
      if (path.length < 2) return none;
      const b = box(path);
      const spanDeg = b.size;
      const shown = path.map((p) => ({
        x: 50 + ((p.x - b.cx) / (b.size || 1)) * 100,
        y: 50 + ((p.y - b.cy) / (b.size || 1)) * 100,
      }));
      if (spanDeg < set.recognise.minSpanDeg) return { ...none, spanDeg, trail: shown };
      const mine = fit(resample(path, n));
      let best = -1;
      let match = { mean: Infinity, pairs: [] as [number, number][] };
      templates.forEach((t, k) => {
        const m = dtw(mine, t, set.recognise.band);
        if (m.mean < match.mean) {
          match = m;
          best = k;
        }
      });
      if (best < 0 || match.mean > set.recognise.maxDistance)
        return { ...none, distance: match.mean, spanDeg, trail: shown };
      const g: Gesture = set.gestures[best];
      const tpl = templates[best];
      const gr = set.grading;
      // Deviation per phase of the gesture: which third of the motion went wrong.
      const sums = [0, 0, 0];
      const counts = [0, 0, 0];
      for (const [i, j] of match.pairs) {
        const phase = Math.min(2, Math.floor((3 * j) / n));
        sums[phase] += Math.hypot(mine[i].x - tpl[j].x, mine[i].y - tpl[j].y);
        counts[phase]++;
      }
      const phaseDeviation = sums.map((s, k) => s / (counts[k] || 1)) as [number, number, number];
      const faults: FaultInput[] = [];
      const pathCost = clampCost((match.mean - gr.pathFree) * gr.pathPerUnit, gr.pathMax);
      if (pathCost > 0) {
        const worst = phaseDeviation.indexOf(Math.max(...phaseDeviation));
        faults.push({ code: 'wand-path', cost: pathCost, segment: worst });
      }
      const shakeCost = clampCost((shake(path, spanDeg) - gr.shakeFree) * gr.shakePerUnit, gr.shakeMax);
      if (shakeCost > 0) faults.push({ code: 'wand-shake', cost: shakeCost });
      const smallCost = clampCost((gr.goodSpanDeg - spanDeg) * gr.smallPerDeg, gr.smallMax);
      if (smallCost > 0) faults.push({ code: 'wand-small', cost: smallCost });
      const ms = path[path.length - 1].t - path[0].t;
      const [lo, hi] = g.durationMs;
      if (ms < lo)
        faults.push({ code: 'wand-fast', cost: clampCost(((lo - ms) / lo) * gr.timePerShare, gr.timeMax) });
      else if (ms > hi)
        faults.push({ code: 'wand-slow', cost: clampCost(((ms - hi) / hi) * gr.timePerShare, gr.timeMax) });
      const kept = faults.filter((f) => f.cost > 0).sort((a, b) => b.cost - a.cost);
      const grade = Math.max(0, 100 - kept.reduce((s, f) => s + f.cost, 0));
      return {
        word: g.word,
        distance: match.mean,
        spanDeg,
        cast: { word: g.word, grade, faults: kept },
        faults: kept,
        trail: shown,
        phaseDeviation,
      };
    },
  };
}
