// Types for the casting engine. The engine is standalone: it never sees story or save
// state, only a cast, the word lexicon and the target's affinities (AGENTS.md).

export type Slot = 'element' | 'form' | 'target' | 'power';

export interface ElementWord {
  id: string;
  name: string;
  slot: 'element';
  mana: number;
}

export interface FormWord {
  id: string;
  name: string;
  slot: 'form';
  mana: number;
  /** B_form in the potency formula. */
  base: number;
}

export interface TargetWord {
  id: string;
  name: string;
  slot: 'target';
  mana: number;
}

export interface PowerWord {
  id: string;
  name: string;
  slot: 'power';
  /** Multiplies the mana of the other words (Parva x0.5, Magna x3). */
  costMultiplier: number;
  /** M_power in the potency formula. */
  potencyMultiplier: number;
}

export type Word = ElementWord | FormWord | TargetWord | PowerWord;

export interface Lexicon {
  rulesVersion: number;
  words: ReadonlyMap<string, Word>;
  /** Grade points a partly known word costs, as a "partly-known" fault (D-013, proposed). */
  partlyKnownCost: number;
  /** How word grades make the spell's grade (D-020, proposed). */
  spellGrade: {
    /** Share of the spell's grade that is the weakest word's grade; the rest is the mean. 0 is a plain mean. */
    weakestWeight: number;
    /** A spell is Strong only when every word grades at least this; 0 means no limit. */
    strongNeedsEach: number;
  };
  /** Grade points a spell loses when its parts come out of order, as a "spell-order" fault (D-020, proposed). */
  orderCost: number;
}

/** One fault found by a grader (rune, voice or wand) in one word of the cast. */
export interface FaultInput {
  /** Stable detector id, such as "stroke-order". */
  code: string;
  /** Grade points this fault cost; the mentor names the largest. */
  cost: number;
  /** Stroke, syllable or phase index inside the word, when the grader knows it. */
  segment?: number;
  /** The player's own stroke, syllable or phase the fault was found in, when the grader paired it (D-020 marks). */
  drawn?: number;
}

/** One recognised and graded word, as the grader hands it over. */
export interface WordCast {
  word: string;
  /** 0 to 100. */
  grade: number;
  faults?: readonly FaultInput[];
}

export interface Fault extends FaultInput {
  /** Position of the word in the cast, from 0. */
  wordIndex: number;
  word: string;
}

/** A fault about the spell as a whole, found by the method's own grader, such as a heart drawn off-centre (D-020). */
export interface SpellFaultInput extends FaultInput {
  /** The word the fault is about. */
  wordIndex: number;
}

export interface Cast {
  words: readonly WordCast[];
  /** Faults about how the parts sit together; they cost the spell's grade, not a word's. */
  faults?: readonly SpellFaultInput[];
}

export interface CastContext {
  /** Words the caster knows. Left out, every lexicon word is known. */
  known?: ReadonlySet<string>;
  /**
   * Words the caster knows only partly. They cast (they never count as unknown) but each one is
   * graded down by the lexicon's partlyKnownCost, as a "partly-known" fault the mentor can name.
   */
  partlyKnown?: ReadonlySet<string>;
  /** Target affinity by element id: 0 immune, 1 neutral, 2 weak. Missing means 1. */
  affinity?: Readonly<Record<string, number>>;
  /** Perk bonuses as fractions (0.1 = +10%), summed into (1 + sum). */
  perks?: readonly number[];
}

export type Band = 'fizzle' | 'weak' | 'sound' | 'strong';

export type FizzleReason = 'grade' | 'grammar' | 'unknown-word';

export interface Spell {
  element: string;
  form: string;
  target?: string;
  power?: string;
  /** Display name, such as "Ignis Sphaera Magna". */
  name: string;
}

export interface CastResult {
  rulesVersion: number;
  /** Null when the words do not make a spell (grammar fizzle). */
  spell: Spell | null;
  /** Whole number 0 to 100. */
  grade: number;
  band: Band;
  fizzled: boolean;
  fizzleReason: FizzleReason | null;
  /** Strong casts (90+) are critical and count toward mastery ranks. */
  critical: boolean;
  /** Every fault, largest cost first. */
  faults: Fault[];
  /** The one fault the mentor names: the largest. */
  primaryFault: Fault | null;
  potency: number;
  mana: number;
}
