// Matching spoken frames against voice prints with dynamic time warping (DTW), in our own code.
// One word against one take: classic DTW (Sakoe and Chiba, 1978). A whole cast against every
// take at once: the one-pass connected-word algorithm (Ney, 1984), with a silence state between
// words, so words can run together or have pauses and are still split and read one by one.

export function distance(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

export interface Alignment {
  /** Cost per step along the best path. */
  mean: number;
  /** For each ref frame, the mean cost of the input frames matched to it. */
  perRef: number[];
  /** For each input frame, the ref frame it was matched to (the first, where it met several). */
  refAt: number[];
  /** For each input frame, the cost of that match. */
  costAt: number[];
}

/** DTW of `input` against `ref`, with the best path laid out both ways. */
export function dtw(input: readonly (readonly number[])[], ref: readonly (readonly number[])[]): Alignment {
  const n = input.length;
  const m = ref.length;
  if (n === 0 || m === 0)
    return { mean: Infinity, perRef: new Array(m).fill(Infinity), refAt: [], costAt: [] };
  const d = input.map((a) => ref.map((b) => distance(a, b)));
  const acc = d.map((row) => row.map(() => Infinity));
  const from: number[][] = d.map((row) => row.map(() => -1));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      if (i === 0 && j === 0) {
        acc[0][0] = d[0][0];
        continue;
      }
      // 0: diagonal, 1: input advances, 2: ref advances
      const options = [
        i > 0 && j > 0 ? acc[i - 1][j - 1] : Infinity,
        i > 0 ? acc[i - 1][j] : Infinity,
        j > 0 ? acc[i][j - 1] : Infinity,
      ];
      let k = 0;
      if (options[1] < options[k]) k = 1;
      if (options[2] < options[k]) k = 2;
      acc[i][j] = options[k] + d[i][j];
      from[i][j] = k;
    }
  }
  const sums = new Array(m).fill(0);
  const counts = new Array(m).fill(0);
  const refAt = new Array<number>(n).fill(0);
  const costAt = new Array<number>(n).fill(0);
  let steps = 0;
  for (let i = n - 1, j = m - 1; i >= 0 && j >= 0;) {
    sums[j] += d[i][j];
    counts[j]++;
    steps++;
    // Walking back, the last write for an input frame is its earliest ref frame.
    refAt[i] = j;
    costAt[i] = d[i][j];
    const k = from[i][j];
    if (k === 0) {
      i--;
      j--;
    } else if (k === 1) i--;
    else if (k === 2) j--;
    else break;
  }
  return { mean: acc[n - 1][m - 1] / steps, perRef: sums.map((s, j) => s / counts[j]), refAt, costAt };
}

export interface Ref {
  word: string;
  take: number;
  frames: readonly (readonly number[])[];
}

export interface Segment {
  ref: number;
  /** First and last input frame (inclusive). */
  from: number;
  to: number;
  /** Match cost per frame, without the word penalty. */
  mean: number;
}

/**
 * Split `input` into a sequence of words from `refs`, with silence allowed before, between and
 * after them. `silent[i]` says frame i is not speech: silence there costs nothing, and silence
 * over speech costs `pauseOnSpeech`. Each word started costs `wordPenalty`.
 */
export function connected(
  input: readonly (readonly number[])[],
  silent: readonly boolean[],
  refs: readonly Ref[],
  pauseOnSpeech: number,
  wordPenalty: number,
): Segment[] {
  interface Node {
    prev: number;
    ref: number;
    from: number;
    to: number;
    cost: number;
  }
  const nodes: Node[] = [];
  const size = refs.map((r) => r.frames.length);
  let cost = refs.map((r) => new Array<number>(r.frames.length).fill(Infinity));
  let start = refs.map((r) => new Array<number>(r.frames.length).fill(0));
  let entry = refs.map((r) => new Array<number>(r.frames.length).fill(0));
  let hist = refs.map((r) => new Array<number>(r.frames.length).fill(-1));
  // The way out of the last frame (a pause, or a word that just ended), as cost and history.
  let exitCost = 0;
  let exitHist = -1;
  let pauseCost = Infinity;
  let pauseHist = -1;

  for (let i = 0; i < input.length; i++) {
    const nCost = refs.map((r) => new Array<number>(r.frames.length).fill(Infinity));
    const nStart = refs.map((r) => new Array<number>(r.frames.length).fill(0));
    const nEntry = refs.map((r) => new Array<number>(r.frames.length).fill(0));
    const nHist = refs.map((r) => new Array<number>(r.frames.length).fill(-1));
    for (let r = 0; r < refs.length; r++) {
      const frames = refs[r].frames;
      for (let j = 0; j < size[r]; j++) {
        let best = cost[r][j];
        let src = j;
        if (j > 0 && cost[r][j - 1] < best) {
          best = cost[r][j - 1];
          src = j - 1;
        }
        if (j > 1 && cost[r][j - 2] < best) {
          best = cost[r][j - 2];
          src = j - 2;
        }
        let s = start[r][src];
        let e = entry[r][src];
        let h = hist[r][src];
        if (j === 0 && exitCost + wordPenalty < best) {
          best = exitCost + wordPenalty;
          s = i;
          e = best;
          h = exitHist;
        }
        if (best === Infinity) continue;
        nCost[r][j] = best + distance(input[i], frames[j]);
        nStart[r][j] = s;
        nEntry[r][j] = e;
        nHist[r][j] = h;
      }
    }
    const pauseFrame = silent[i] ? 0 : pauseOnSpeech;
    const nPause = Math.min(pauseCost, exitCost) + pauseFrame;
    const nPauseHist = pauseCost <= exitCost ? pauseHist : exitHist;

    // The best word that ends on this frame becomes a history node.
    let endR = -1;
    for (let r = 0; r < refs.length; r++) {
      const last = size[r] - 1;
      if (nCost[r][last] < (endR < 0 ? Infinity : nCost[endR][size[endR] - 1])) endR = r;
    }
    cost = nCost;
    start = nStart;
    entry = nEntry;
    hist = nHist;
    pauseCost = nPause;
    pauseHist = nPauseHist;
    const endCost = endR < 0 ? Infinity : cost[endR][size[endR] - 1];
    if (endR >= 0 && endCost < pauseCost) {
      const last = size[endR] - 1;
      const frames = i - start[endR][last] + 1;
      nodes.push({
        prev: hist[endR][last],
        ref: endR,
        from: start[endR][last],
        to: i,
        cost: (endCost - entry[endR][last]) / frames,
      });
      exitCost = endCost;
      exitHist = nodes.length - 1;
    } else {
      exitCost = pauseCost;
      exitHist = pauseHist;
    }
  }
  const out: Segment[] = [];
  for (let k = exitHist; k >= 0; k = nodes[k].prev) {
    const n = nodes[k];
    out.unshift({ ref: n.ref, from: n.from, to: n.to, mean: n.cost });
  }
  return out;
}
