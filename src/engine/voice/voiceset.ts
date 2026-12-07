// Check the voice data at load (src/data/voice.json): every number present and sane, every word
// with its syllables. A bad file fails loudly rather than grading wrong.
import type { VoiceSet } from './types.ts';

const NUMBERS = [
  'rulesVersion',
  'frameMs',
  'hopMs',
  'melBands',
  'cepstra',
  'speechAboveFloorDb',
  'speechBelowPeakDb',
  'minWordMs',
  'wordPenalty',
  'pauseOnSpeech',
  'baselineFloor',
  'minTypical',
  'takes',
] as const;

const GROUPS = {
  clarity: ['freeRatio', 'perRatio', 'max', 'rejectRatio'],
  pace: ['rushedBelow', 'draggedAbove', 'perUnit', 'max'],
  hesitation: ['freeMs', 'perSecond', 'max'],
  cutOff: ['withinMs', 'cost'],
} as const;

const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export function parseVoiceSet(raw: unknown): VoiceSet {
  const d = raw as Record<string, unknown>;
  if (!d || typeof d !== 'object') throw new Error('voice: data must be an object');
  for (const k of NUMBERS) if (!positive(d[k])) throw new Error(`voice: "${k}" must be a number 0 or more`);
  for (const [g, keys] of Object.entries(GROUPS)) {
    const grp = d[g] as Record<string, unknown> | undefined;
    for (const k of keys)
      if (!positive(grp?.[k])) throw new Error(`voice: "${g}.${k}" must be a number 0 or more`);
  }
  if ((d.hopMs as number) <= 0 || (d.frameMs as number) < (d.hopMs as number))
    throw new Error('voice: frameMs must be at least hopMs, and hopMs over 0');
  if (!Array.isArray(d.words) || d.words.length === 0) throw new Error('voice: needs words');
  const seen = new Set<string>();
  for (const w of d.words as Record<string, unknown>[]) {
    if (typeof w.id !== 'string' || typeof w.say !== 'string')
      throw new Error('voice: each word needs id and say');
    if (seen.has(w.id)) throw new Error(`voice: "${w.id}" is listed twice`);
    seen.add(w.id);
    if (
      !Array.isArray(w.syllables) ||
      w.syllables.length === 0 ||
      w.syllables.some((s) => typeof s !== 'string' || !s)
    )
      throw new Error(`voice: "${w.id}" needs syllables`);
  }
  return d as unknown as VoiceSet;
}
