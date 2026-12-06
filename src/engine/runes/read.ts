// Read runes: recognise each traced rune ($Q), then grade it against its template. Hands the
// casting engine words with grades and faults (resolveCast). Pure: no clock, no randomness.
import type { Cast } from '../casting/types.ts';
import { gradeStrokes } from './grade.ts';
import { type Cloud, classify, toCloud } from './qdollar.ts';
import type { Point, RuneReading, RuneSet, RuneTrace } from './types.ts';

export interface RuneReader {
  readonly set: RuneSet;
  /** Recognise and grade one rune. An empty trace, or one too far from every template, reads as null. */
  read(trace: RuneTrace): RuneReading;
}

function size(strokes: readonly (readonly Point[])[]): number {
  const all = strokes.flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/** Build the template clouds once; reuse the reader for every cast. */
export function createReader(set: RuneSet): RuneReader {
  const clouds: Cloud[] = set.runes.map((t) => toCloud(t.strokes, set.recognise.points));
  return {
    set,
    read(trace) {
      const strokes = trace.strokes.filter((s) => s.length > 0);
      const none: RuneReading = { word: null, distance: Infinity, runnerUp: null, cast: null };
      if (strokes.length === 0) return none;
      const xy: Point[][] = strokes.map((s) => s.map((p) => ({ x: p.x, y: p.y })));
      if (size(xy) < set.recognise.minSizePx) return none;
      const match = classify(toCloud(xy, set.recognise.points), clouds);
      const tpl = set.runes[match.index];
      const runnerUp = set.runes[match.runnerUp]?.word ?? null;
      // With the wrong number of strokes the shape is the only evidence, so it must be closer (D-017).
      const limit =
        tpl && strokes.length !== tpl.strokes.length
          ? set.recognise.maxDistanceWrongCount
          : set.recognise.maxDistance;
      if (!tpl || match.distance > limit) {
        return { ...none, distance: match.distance, runnerUp: tpl?.word ?? null };
      }
      const first = strokes[0][0];
      const lastStroke = strokes[strokes.length - 1];
      const durationMs = lastStroke[lastStroke.length - 1].t - first.t;
      const { grade, faults } = gradeStrokes(xy, durationMs, match.distance, tpl, set.grading);
      return { word: tpl.word, distance: match.distance, runnerUp, cast: { word: tpl.word, grade, faults } };
    },
  };
}

/**
 * Read a whole cast: runes drawn one after another, read in that order. Returns null when any
 * rune is unreadable, with the index of the first one, so the game can ask for a retrace.
 */
export function readCast(
  reader: RuneReader,
  traces: readonly RuneTrace[],
): { cast: Cast; readings: RuneReading[] } | { cast: null; readings: RuneReading[]; unreadable: number } {
  const readings = traces.map((t) => reader.read(t));
  const unreadable = readings.findIndex((r) => r.cast === null);
  if (unreadable >= 0) return { cast: null, readings, unreadable };
  return { cast: { words: readings.map((r) => r.cast!) }, readings };
}
