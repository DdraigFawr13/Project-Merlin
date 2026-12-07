// Maren's line for a spoken cast (P4.S1). Like the rune line it only describes what the voice
// grader and the casting engine decided (GAME-03), and the same mistake always gets the same words.
import type { CastResult, Lexicon } from '../engine/casting/types.ts';
import type { Heard, VoiceSet } from '../engine/voice/index.ts';
import type { MentorData, MentorLine } from './types.ts';

function fill(text: string, vars: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all);
}

/** The line for a spoken cast: a hearing problem first, then a grammar fizzle, then the largest fault. */
export function sayVoice(
  heard: Heard,
  result: CastResult | null,
  data: MentorData,
  set: VoiceSet,
  lexicon: Lexicon,
): MentorLine {
  const name = (id: string) => lexicon.words.get(id)?.name ?? id;
  const line = (key: string, vars: Record<string, string> = {}): MentorLine => ({
    key,
    text: fill(data.lines[key] ?? data.lines.unknown, vars),
  });
  if (heard.problem === 'unclear')
    return line('voice-unclear', { ordinal: data.ordinals[heard.unclearIndex ?? 0] ?? 'next' });
  if (heard.problem) return line(`voice-${heard.problem}`);
  if (!result) return line('voice-silent');
  if (result.fizzleReason === 'grammar') return line('grammar');
  const f = result.primaryFault;
  if (!f) return line('voice-clean', { spell: result.spell?.name ?? '' });
  const word = set.words.find((w) => w.id === f.word);
  const vars: Record<string, string> = {
    word: name(f.word),
    rune: name(f.word),
    say: word?.say ?? name(f.word),
    cost: String(f.cost),
  };
  if (f.segment !== undefined && word) vars.syllable = word.syllables[f.segment] ?? '';
  return line(f.code in data.lines ? f.code : 'unknown', vars);
}
