// Teach and hear (P4.S1, D-021 Proposed). The player teaches each word in their own voice; a cast
// is split into words against those voice prints, each word graded on how closely it matches the
// player's own takes (clarity), its pace, the silence before it and a clean finish, then handed to
// the casting engine as graded words. All on the phone; deterministic for the same samples.
import type { FaultInput, WordCast } from '../casting/types.ts';
import { analyse, speechSpan } from './features.ts';
import { connected, dtw } from './match.ts';
import type { Ref } from './match.ts';
import type { Features, HeardWord, Recording, VoicePrint, VoiceProblem, VoiceSet } from './types.ts';

const round = (v: number) => Math.round(v * 100) / 100;

/** Frames of the speech in a take, with two frames of margin, or null when there is no speech. */
function trimmed(f: Features, minFrames: number): number[][] | null {
  const span = speechSpan(f.speech);
  if (!span || span[1] - span[0] + 1 < minFrames) return null;
  const from = Math.max(0, span[0] - 2);
  const to = Math.min(f.frames.length - 1, span[1] + 2);
  return f.frames.slice(from, to + 1).map((fr) => fr.map(round));
}

export type Learned = { ok: true; print: VoicePrint } | { ok: false; problem: 'silent'; take: number };

/** Make a voice print from the player's takes of one word. */
export function learn(word: string, takes: readonly Recording[], set: VoiceSet): Learned {
  const minFrames = Math.ceil(set.minWordMs / set.hopMs);
  const frames: number[][][] = [];
  for (const [i, rec] of takes.entries()) {
    const t = trimmed(analyse(rec, set), minFrames);
    if (!t) return { ok: false, problem: 'silent', take: i };
    frames.push(t);
  }
  let sum = 0;
  let pairs = 0;
  for (let a = 0; a < frames.length; a++)
    for (let b = 0; b < frames.length; b++)
      if (a !== b) {
        sum += dtw(frames[a], frames[b]).mean;
        pairs++;
      }
  return { ok: true, print: { word, takes: frames, baseline: pairs ? round(sum / pairs) : 0 } };
}

/** The player's typical take-to-take difference: the median of the prints' baselines. */
function typical(prints: readonly VoicePrint[], least: number): number {
  const b = prints.map((p) => p.baseline).sort((x, y) => x - y);
  return Math.max(least, b[Math.floor(b.length / 2)]);
}

export interface Heard {
  /** Why nothing could be cast, or null. */
  problem: VoiceProblem | null;
  /** With problem "unclear": the word that could not be made out. */
  unclearIndex: number | null;
  words: HeardWord[];
  /** Graded words for the casting engine, or empty when there is a problem. */
  cast: WordCast[];
}

/** Hear a cast: split it into the player's taught words and grade each one. */
export function hear(rec: Recording, prints: readonly VoicePrint[], set: VoiceSet): Heard {
  const none = (problem: VoiceProblem): Heard => ({ problem, unclearIndex: null, words: [], cast: [] });
  if (prints.length === 0) return none('no-prints');
  const f = analyse(rec, set);
  const span = speechSpan(f.speech);
  const minFrames = Math.ceil(set.minWordMs / set.hopMs);
  if (!span || span[1] - span[0] + 1 < minFrames) return none('silent');

  const scale = typical(prints, set.minTypical);
  const floor = scale * set.baselineFloor;
  const refs: Ref[] = prints.flatMap((p) => p.takes.map((frames, take) => ({ word: p.word, take, frames })));
  const from = Math.max(0, span[0] - 2);
  const to = Math.min(f.frames.length - 1, span[1] + 2);
  const input = f.frames.slice(from, to + 1);
  const silent = f.speech.slice(from, to + 1).map((s) => !s);
  const segments = connected(input, silent, refs, set.pauseOnSpeech * scale, set.wordPenalty * scale).filter(
    (s) => s.to - s.from + 1 >= minFrames,
  );
  // Speech that matches no taught word well enough to be a word at all.
  if (segments.length === 0) return { problem: 'unclear', unclearIndex: 0, words: [], cast: [] };

  const words: HeardWord[] = [];
  let lastSpeech = -1;
  for (const s of segments) {
    const ref = refs[s.ref];
    const print = prints.find((p) => p.word === ref.word)!;
    const base = Math.max(print.baseline, floor, set.minTypical);
    // Speech inside the segment, in cast frames, for pace and the silence before it.
    const seg = f.speech.slice(from + s.from, from + s.to + 1);
    const first = seg.indexOf(true);
    const last = seg.lastIndexOf(true);
    const spoken = first < 0 ? s.to - s.from + 1 : last - first + 1;
    const refSpeech = ref.frames.length - 4; // the print keeps two frames of margin each side
    const at = from + s.from + Math.max(0, first);
    const gapMs = lastSpeech < 0 ? 0 : Math.max(0, at - lastSpeech - 1) * set.hopMs;
    lastSpeech = from + s.from + (last < 0 ? s.to - s.from : last);
    // Which syllable matched worst: the print's frames split by syllable letters (an approximation).
    const { perRef } = dtw(input.slice(s.from, s.to + 1), ref.frames);
    const syl = set.words.find((w) => w.id === ref.word)?.syllables ?? [ref.word];
    const letters = syl.reduce((n, x) => n + x.length, 0);
    let worst = 0;
    let worstCost = -Infinity;
    let edge = 0;
    for (const [k, x] of syl.entries()) {
      const a = Math.round((edge / letters) * perRef.length);
      edge += x.length;
      const b = Math.max(a + 1, Math.round((edge / letters) * perRef.length));
      const part = perRef.slice(a, b);
      const mean = part.reduce((t, v) => t + v, 0) / part.length;
      if (mean > worstCost) {
        worstCost = mean;
        worst = k;
      }
    }
    words.push({
      word: ref.word,
      from: from + s.from,
      to: from + s.to,
      ratio: round(s.mean / base),
      pace: round(spoken / Math.max(1, refSpeech)),
      gapMs,
      worstSyllable: worst,
    });
  }

  // Speech the matcher gave to silence because no taught word fits it: an untaught or garbled word.
  const covered = (i: number) => words.some((w) => i >= w.from && i <= w.to);
  let run = 0;
  for (let i = span[0]; i <= span[1]; i++) {
    run = f.speech[i] && !covered(i) ? run + 1 : 0;
    if (run >= minFrames) {
      return { problem: 'unclear', unclearIndex: words.filter((w) => w.to < i).length, words, cast: [] };
    }
  }
  const unclear = words.findIndex((w) => w.ratio > set.clarity.rejectRatio);
  if (unclear >= 0) return { problem: 'unclear', unclearIndex: unclear, words, cast: [] };

  const endGapMs = (f.frames.length - 1 - lastSpeech) * set.hopMs;
  const cast = words.map((w, i) => grade(w, i === words.length - 1 ? endGapMs : Infinity, set));
  return { problem: null, unclearIndex: null, words, cast };
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));

/** Grade one heard word. `endGapMs` is the silence after it when it is the last word. */
export function grade(w: HeardWord, endGapMs: number, set: VoiceSet): WordCast {
  const faults: FaultInput[] = [];
  const { clarity, pace, hesitation, cutOff } = set;
  const unclear = clamp((w.ratio - clarity.freeRatio) * clarity.perRatio, clarity.max);
  if (unclear > 0) faults.push({ code: 'voice-clarity', cost: unclear, segment: w.worstSyllable });
  if (w.pace < pace.rushedBelow) {
    const c = clamp((pace.rushedBelow - w.pace) * pace.perUnit, pace.max);
    if (c > 0) faults.push({ code: 'voice-rushed', cost: c });
  } else if (w.pace > pace.draggedAbove) {
    const c = clamp((w.pace - pace.draggedAbove) * pace.perUnit, pace.max);
    if (c > 0) faults.push({ code: 'voice-dragged', cost: c });
  }
  const pause = clamp(((w.gapMs - hesitation.freeMs) / 1000) * hesitation.perSecond, hesitation.max);
  if (pause > 0) faults.push({ code: 'voice-hesitation', cost: pause });
  if (endGapMs < cutOff.withinMs) faults.push({ code: 'voice-cut-off', cost: cutOff.cost });
  const lost = faults.reduce((s, x) => s + x.cost, 0);
  return { word: w.word, grade: Math.max(0, 100 - lost), faults };
}
