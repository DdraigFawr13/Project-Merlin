// Voice recogniser and grader (P4.S1): the player's speech in, graded words out for the casting
// engine (D-020 one grammar). Standalone like the rune reader: imports only its own folder, the
// casting types and the voice data (tests/voice/standalone.test.ts).
import voiceData from '../../data/voice.json';
import { parseVoiceSet } from './voiceset.ts';

export { analyse, speechFrames, speechSpan } from './features.ts';
export { connected, dtw } from './match.ts';
export { compareTakes, hear, learn, grade, syllableMatches } from './hear.ts';
export type { Heard, Learned, TakesMatch } from './hear.ts';
export { parseVoiceSet } from './voiceset.ts';
export type * from './types.ts';

/** The voice data, checked at load. */
export const defaultVoiceSet = parseVoiceSet(voiceData);
