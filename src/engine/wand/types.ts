// Types for the wand reader (P4.S2 sample, D-020): the phone swung as a wand. Like the rune
// reader it never sees story state, the clock or randomness; times come in with the samples.
import type { FaultInput, WordCast } from '../casting/types.ts';

/** A point of the wand tip's path as the player sees it: x right, y up, in centimetres. */
export interface PathPoint {
  x: number;
  y: number;
  /** Milliseconds, from the capture's own clock. */
  t: number;
}

/** A plain 3-vector in the phone's own frame (x right, y to the top, z out of the screen). */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** One orientation sample, as DeviceOrientationEvent gives it: degrees, Z-X'-Y' per the spec. */
export interface OrientationSample {
  /** Milliseconds. */
  t: number;
  alpha: number;
  beta: number;
  gamma: number;
}

export interface Gesture {
  word: string;
  /** The motion's own name, such as "Orbit". */
  motion: string;
  hint: string;
  /** Comfortable time band, ms. */
  durationMs: readonly [number, number];
  /** The tip path, x right and y up, in a 0-100 box. */
  points: readonly (readonly [number, number])[];
}

export interface WandSet {
  rulesVersion: number;
  /** How long the wand is, from the hand to the tip, in cm. */
  wandLengthCm: number;
  recognise: { points: number; band: number; maxDistance: number; minSpanCm: number };
  grading: {
    pathFree: number;
    pathPerUnit: number;
    pathMax: number;
    shakeFree: number;
    shakePerUnit: number;
    shakeMax: number;
    goodSpanCm: number;
    smallPerCm: number;
    smallMax: number;
    timePerShare: number;
    timeMax: number;
  };
  gestures: readonly Gesture[];
}

/** Codes the wand grader emits. Segment is the phase of the motion: 0 opening, 1 middle, 2 close. */
export type WandFaultCode = 'wand-path' | 'wand-shake' | 'wand-small' | 'wand-fast' | 'wand-slow';

export interface WandReading {
  /** The gesture read, or null when the swing matched nothing or barely moved. */
  word: string | null;
  /** DTW mean distance to the best gesture. */
  distance: number;
  /** Swing size, the larger of width and height, in centimetres. */
  spanCm: number;
  /** The word cast for the casting engine, or null when unreadable. */
  cast: WordCast | null;
  /** Each faults' cost, for screens (same as cast.faults). */
  faults: readonly FaultInput[];
  /** The player's path scaled into the gesture's 0-100 box, x right and y up, for the trail. */
  trail: { x: number; y: number }[];
  /** Mean deviation per phase (opening, middle, close), for the trail's marks. */
  phaseDeviation: [number, number, number];
}
