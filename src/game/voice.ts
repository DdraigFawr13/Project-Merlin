// Practice voice (P4.S1): hear a spoken spell against the player's voice prints, let the casting
// engine make the spell and order the faults, and have Maren name the largest. The UI only shows
// this result (GAME-02).
import { defaultLexicon, resolveCast } from '../engine/casting/index.ts';
import type { CastResult } from '../engine/casting/index.ts';
import { defaultVoiceSet, hear } from '../engine/voice/index.ts';
import type { Heard, Recording, VoicePrint } from '../engine/voice/index.ts';
import { defaultMentor } from '../mentor/index.ts';
import type { MentorLine } from '../mentor/index.ts';
import { sayVoice } from '../mentor/voice.ts';

export interface VoiceResult {
  heard: Heard;
  /** The engine's outcome, or null when nothing could be heard as words. */
  result: CastResult | null;
  line: MentorLine;
}

export function speak(rec: Recording, prints: readonly VoicePrint[], set = defaultVoiceSet): VoiceResult {
  const heard = hear(rec, prints, set);
  const result = heard.problem ? null : resolveCast({ words: heard.cast }, defaultLexicon);
  return { heard, result, line: sayVoice(heard, result, defaultMentor, set, defaultLexicon) };
}
