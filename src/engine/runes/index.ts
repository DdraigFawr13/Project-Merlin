// Rune recogniser and grader: touch traces in, graded words out for the casting engine.
// Standalone like the casting engine; imports only its own folder, the casting types and the
// rune data (tests/runes/standalone.test.ts).
import runesData from '../../data/runes.json';
import { parseRuneSet } from './runeset.ts';
import { createReader } from './read.ts';

export { createReader, readCast } from './read.ts';
export type { RuneReader } from './read.ts';
export { parseRuneSet } from './runeset.ts';
export { gradeStrokes } from './grade.ts';
export { boxOf, heartOffCentre, notch, settleMark, vesselFrame, MARK_SIZE } from './compose.ts';
export type { VesselFrame } from './compose.ts';
export type * from './types.ts';

/** The slice's runes (docs/specs/first.md), checked at load. */
export const defaultRuneSet = parseRuneSet(runesData);

export const defaultReader = createReader(defaultRuneSet);
