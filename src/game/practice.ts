// Practice one rune: read and grade the trace, let the casting engine order the faults, and have
// the mentor name the largest one with a replay. The UI only shows this result (GAME-02).
import { band, defaultLexicon, resolveCast } from '../engine/casting/index.ts';
import type { Band, Fault } from '../engine/casting/index.ts';
import { defaultReader } from '../engine/runes/index.ts';
import type { RuneTemplate, RuneTrace } from '../engine/runes/index.ts';
import { buildReplay, defaultMentor, say } from '../mentor/index.ts';
import type { MentorLine, Replay } from '../mentor/index.ts';

export interface PracticeResult {
  /** The rune that was read, or null when unreadable. */
  template: RuneTemplate | null;
  grade: number | null;
  /** The rune's own grade band (a single rune is not a spell, so no grammar fizzle here). */
  band: Band | null;
  /** Every fault, largest first; the first is the one the mentor names. */
  faults: Fault[];
  line: MentorLine;
  replay: Replay | null;
}

export function practise(trace: RuneTrace, intended?: RuneTemplate, reader = defaultReader): PracticeResult {
  const reading = reader.read(trace);
  const template = reading.word ? (reader.set.runes.find((r) => r.word === reading.word) ?? null) : null;
  const drawnStrokes = trace.strokes.filter((s) => s.length > 0).length;
  if (!reading.cast || !template) {
    return {
      template: null,
      grade: null,
      band: null,
      faults: [],
      line: say({ template: null, fault: null, drawnStrokes, intended }, defaultMentor),
      replay: null,
    };
  }
  const result = resolveCast({ words: [reading.cast] }, defaultLexicon);
  const fault = result.primaryFault;
  return {
    template,
    grade: result.grade,
    band: band(result.grade),
    faults: result.faults,
    line: say({ template, fault, drawnStrokes, intended }, defaultMentor),
    replay: buildReplay(trace, template, fault, result.faults, defaultMentor),
  };
}
