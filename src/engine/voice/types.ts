// Types for the voice recogniser and grader (P4.S1). Standalone like the casting engine: it takes
// sound samples and the player's own voice prints, and hands the engine graded words (D-020 one
// grammar). It never sees story or save state, a clock or randomness (GAME-01).

/** A recording: mono samples (-1 to 1) at a sample rate in Hz. */
export interface Recording {
  samples: ArrayLike<number>;
  rate: number;
}

export interface VoiceWord {
  /** Word id in the lexicon (src/data/words.json). */
  id: string;
  /** How to say it, for the screen, such as "IG-nis". */
  say: string;
  /** Syllables, in order; their letter counts split the voice print to name a syllable. */
  syllables: readonly string[];
}

export interface VoiceSet {
  rulesVersion: number;
  frameMs: number;
  hopMs: number;
  melBands: number;
  cepstra: number;
  speechAboveFloorDb: number;
  speechBelowPeakDb: number;
  minWordMs: number;
  /** Match cost for starting a word, in units of the player's typical take-to-take difference. */
  wordPenalty: number;
  /** Match cost of a spoken frame given to silence, in the same units. */
  pauseOnSpeech: number;
  /** Smallest take-to-take difference a print may have, as a share of the typical one, so a too-perfect pair does not make every cast unclear. */
  baselineFloor: number;
  /** Smallest typical take-to-take difference, in feature units. */
  minTypical: number;
  clarity: { freeRatio: number; perRatio: number; max: number; rejectRatio: number };
  pace: { rushedBelow: number; draggedAbove: number; perUnit: number; max: number };
  hesitation: { freeMs: number; perSecond: number; max: number };
  cutOff: { withinMs: number; cost: number };
  /** Takes the player records per word when teaching it. */
  takes: number;
  words: readonly VoiceWord[];
}

/** Sound turned into frames: cepstra per frame and the frame's level in dB. */
export interface Features {
  frames: number[][];
  level: number[];
  /** True where the frame is speech. */
  speech: boolean[];
  hopMs: number;
}

/** One word taught in the player's own voice: its takes as frames, trimmed to the speech. */
export interface VoicePrint {
  word: string;
  takes: number[][][];
  /** Mean match cost between the takes: how much the player's own voice varies on this word. */
  baseline: number;
  /** Loudness in dB per frame of each take, for drawing (P4.S3); prints taught before have none. */
  levels?: number[][];
}

/** How well one syllable matched, 0 to 100, on the same scale as the clarity grade. */
export interface SyllableMatch {
  text: string;
  score: number;
}

/** A voice laid over the taught one, frame by frame, for drawing (P4.S3). */
export interface VoiceTrace {
  /** Loudness in dB per frame of the voice being judged. */
  level: number[];
  /** The taught take's loudness at the frame each one was matched to; null where the print has no levels. */
  taught: (number | null)[];
  /** Match cost per frame over the allowed difference: 1 or less sounds like the player's own takes. */
  fit: number[];
}

/** One word heard in a cast. */
export interface HeardWord {
  word: string;
  /** Frames of the cast the word covers, first and last (inclusive). */
  from: number;
  to: number;
  /** The word's match cost per frame over its print's baseline: 1 sounds like the player's own takes. */
  ratio: number;
  /** Spoken length over the print's length. */
  pace: number;
  /** Silence before the word, in ms (0 for the first word). */
  gapMs: number;
  /** Syllable index that matched worst. */
  worstSyllable: number;
  /** Each syllable's match. */
  syllables: SyllableMatch[];
  /** The spoken word laid over the take it matched best. */
  trace: VoiceTrace;
}

export type VoiceProblem = 'silent' | 'unclear' | 'no-prints';
