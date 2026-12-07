// Types for the rune recogniser and grader. Like the casting engine, it is standalone: it sees a
// touch trace and the rune data, never story or save state (AGENTS.md "Project rules").
import type { WordCast } from '../casting/types.ts';

/** One touch sample: x, y in screen pixels (y down) and t in milliseconds from any origin. */
export interface TracePoint {
  x: number;
  y: number;
  t: number;
}

/** One finger-down to finger-up path. */
export type Stroke = readonly TracePoint[];

/** Every stroke of one rune, in the order they were drawn. */
export interface RuneTrace {
  strokes: readonly Stroke[];
}

export interface Point {
  x: number;
  y: number;
}

export interface RuneTemplate {
  word: string;
  name: string;
  /** Strokes in drawing order, each a polyline on a 0-100 box, in drawing direction. */
  strokes: readonly (readonly Point[])[];
  /** Target duration band, first touch to last lift. */
  durationMs: readonly [number, number];
  /** How to draw it, in words. */
  hint: string;
  /** False for a rune that looks the same turned (a circle): no slant fault. Default true. */
  slant?: boolean;
  /** True for a vessel that should close where it began (Sphaera, Murus): a gap is a fault (D-020). */
  closed?: boolean;
}

export interface RecogniseConfig {
  /** Points per resampled cloud ($Q uses 32). */
  points: number;
  /** Largest mean squared distance accepted as a match; above it the rune is unreadable. */
  maxDistance: number;
  /** The same limit when the stroke count differs from the template's: tighter, since only the shape counts. */
  maxDistanceWrongCount: number;
  /** Smallest rune, in pixels on its larger side; anything smaller is unreadable (a tap or a slip). */
  minSizePx: number;
}

/** Grade points each fault costs (D-011, proposed). */
export interface GradingConfig {
  /** Points per resampled stroke when comparing shapes. */
  strokePoints: number;
  strokeCount: number;
  order: number;
  /** Per stroke drawn backwards. */
  direction: number;
  /** Mean distance per stroke, as a fraction of the rune's size, that costs nothing. */
  shapeTolerance: number;
  /** Points per unit of mean distance beyond the tolerance. */
  shapePerUnit: number;
  shapeMaxPerStroke: number;
  /** Stretch of the whole rune along x or y, as a fraction, forgiven before shape is graded (P2.S4). */
  proportionTolerance: number;
  /** Mean wobble per stroke (distance from a point to the average of its neighbours, as a fraction of the rune's size) that costs nothing (P2.S4). */
  wobbleTolerance: number;
  /** Points per unit of wobble beyond the tolerance. */
  wobblePerUnit: number;
  wobbleMaxPerStroke: number;
  /** Degrees of tilt that cost nothing. */
  slantTolerance: number;
  slantPerDegree: number;
  slantMax: number;
  /** Largest duration cost: at 0 ms, or at twice the band maximum; linear from the band edge. */
  durationMax: number;
  /** A closed vessel's gap, start to end, as a fraction of its stroke's length, that costs nothing (D-020). */
  vesselGapTolerance: number;
  vesselGapPerUnit: number;
  vesselGapMax: number;
}

/** How the parts of a heart-and-vessel spell are graded together (D-020, proposed). */
export interface ComposeConfig {
  /** The heart's distance from the vessel's centre, as a fraction of the vessel's radius, that costs nothing. */
  heartFreeOffset: number;
  heartPerUnit: number;
  heartMax: number;
}

export interface RuneSet {
  rulesVersion: number;
  recognise: RecogniseConfig;
  grading: GradingConfig;
  compose: ComposeConfig;
  runes: readonly RuneTemplate[];
}

/** What the recogniser and grader read from one rune. */
export interface RuneReading {
  /** The recognised word, or null when no template is close enough. */
  word: string | null;
  /** $Q mean squared distance to the best template (lower is closer). */
  distance: number;
  /** The runner-up word, so a caller can show what it was nearly read as. */
  runnerUp: string | null;
  /** The graded word for the casting engine; null when the rune was unreadable. */
  cast: WordCast | null;
}
