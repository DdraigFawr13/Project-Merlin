// Casting engine: takes a graded cast, returns {spell, grade, faults, potency} and mana.
// Standalone so another game (Pantheon) could call it; imports nothing outside this folder
// except the word data (tests/engine/standalone.test.ts).
import wordsData from '../../data/words.json';
import { parseLexicon } from './lexicon.ts';

export { resolveCast } from './cast.ts';
export { parseLexicon } from './lexicon.ts';
export {
  band,
  quality,
  potency,
  FIZZLE_BELOW,
  SOUND_FROM,
  STRONG_FROM,
  WEAK_FROM,
  Q_CRITICAL,
} from './rules.ts';
export type * from './types.ts';

/** The slice's words (docs/specs/first.md), checked at load. */
export const defaultLexicon = parseLexicon(wordsData);
