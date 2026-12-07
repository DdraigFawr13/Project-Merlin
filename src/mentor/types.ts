// Types for the mentor. The mentor only describes what the grader and the casting engine already
// decided; it never changes a diagnosis, grade or reward (AGENTS.md "Project rules", GAME-03).
import type { Fault } from '../engine/casting/types.ts';
import type { RuneTemplate } from '../engine/runes/types.ts';

export interface MentorData {
  ordinals: readonly string[];
  lines: Readonly<Record<string, string>>;
  /** Short label per fault code, for the points list (D-020). */
  names: Readonly<Record<string, string>>;
}

/** What the mentor is told about one rune cast. */
export interface MentorInput {
  /** The rune that was read, or null when it was unreadable. */
  template: RuneTemplate | null;
  /** The one fault to name: the casting engine's primaryFault (the largest). */
  fault: Fault | null;
  /** How many strokes the player drew. */
  drawnStrokes: number;
  /** The rune the player meant to trace, when the screen knows it. */
  intended?: RuneTemplate;
  /**
   * Why a whole spell fizzled, when it was a spell. Grammar and unknown words come before any rune
   * fault: no stroke fix helps a spell that cannot be cast. A grade fizzle names the largest fault.
   */
  fizzleReason?: 'grammar' | 'unknown-word' | 'grade' | null;
}

export interface MentorLine {
  /** Which line was used: a fault code, or clean, unreadable, misread. */
  key: string;
  text: string;
}
