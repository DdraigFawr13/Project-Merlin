// Practice wand (P4.S2 sample, D-020): read and grade each swing, then cast the swings as one
// spell through the same casting engine as runes. The screen only shows these results (GAME-02).
import { band, defaultLexicon, resolveCast } from '../engine/casting/index.ts';
import type { Band, CastResult } from '../engine/casting/index.ts';
import { defaultWandReader } from '../engine/wand/index.ts';
import type { Gesture, PathPoint, WandReading } from '../engine/wand/index.ts';
import { sayWand } from '../mentor/wand.ts';
import type { MentorLine } from '../mentor/index.ts';

export interface SwingResult {
  reading: WandReading;
  gesture: Gesture | null;
  grade: number | null;
  /** The swing's own band (one motion is not a spell). */
  band: Band | null;
  line: MentorLine;
}

const gestureOf = (word: string | null, reader = defaultWandReader) =>
  word ? (reader.set.gestures.find((g) => g.word === word) ?? null) : null;

/** Read one swing and have Maren name its largest fault. */
export function practiseSwing(path: readonly PathPoint[], reader = defaultWandReader): SwingResult {
  const reading = reader.read(path);
  const gesture = gestureOf(reading.word, reader);
  if (!reading.cast || !gesture) {
    const tiny = path.length > 1 && reading.spanDeg < reader.set.recognise.minSpanDeg;
    return {
      reading,
      gesture: null,
      grade: null,
      band: null,
      line: sayWand({ gesture: null, fault: null, tiny }),
    };
  }
  const result = resolveCast({ words: [reading.cast] }, defaultLexicon);
  const fault = result.primaryFault;
  return {
    reading,
    gesture,
    grade: result.grade,
    band: band(result.grade),
    line: sayWand({ gesture, fault }),
  };
}

export interface WandSpell {
  result: CastResult;
  line: MentorLine;
}

/** Cast read swings, in the order swung, as one spell. */
export function castSwings(swings: readonly SwingResult[], reader = defaultWandReader): WandSpell {
  const words = swings.flatMap((s) => (s.reading.cast ? [s.reading.cast] : []));
  const result = resolveCast({ words }, defaultLexicon);
  const fault = result.primaryFault;
  const gesture = fault ? gestureOf(fault.word, reader) : gestureOf(words[0]?.word ?? null, reader);
  const line = sayWand({ gesture, fault, fizzleReason: result.fizzleReason, spell: result.spell?.name });
  return { result, line };
}
