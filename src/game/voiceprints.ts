// The player's voice prints (P4.S1), kept on the phone only and never sent anywhere. A print is
// the sound features of a taught word, not the recording: the audio itself is never kept.
// Versioned like the save (GAME-05); a store that cannot be read is set aside, never overwritten.
import type { VoicePrint } from '../engine/voice/index.ts';
import type { SaveStore } from './save.ts';

export const PRINTS_VERSION = 1;
export const PRINTS_KEY = 'ember-archive/voice-prints';
export const PRINTS_ASIDE_KEY = 'ember-archive/voice-prints-unreadable';

export interface PrintsData {
  version: number;
  /** The voice rules version the prints were made under; other versions are taught again. */
  rulesVersion: number;
  prints: VoicePrint[];
}

const isFrames = (t: unknown) =>
  Array.isArray(t) &&
  t.every((f) => Array.isArray(f) && f.every((v) => typeof v === 'number' && Number.isFinite(v)));

function check(d: PrintsData): string | null {
  if (!d || d.version !== PRINTS_VERSION || typeof d.rulesVersion !== 'number' || !Array.isArray(d.prints))
    return 'unknown format';
  for (const p of d.prints) {
    if (typeof p.word !== 'string' || typeof p.baseline !== 'number' || !Array.isArray(p.takes))
      return 'bad print';
    if (!p.takes.every(isFrames)) return 'bad print frames';
    if (p.levels !== undefined && !isFrames(p.levels)) return 'bad print levels';
  }
  return null;
}

export type LoadedPrints = { ok: true; prints: VoicePrint[] } | { ok: false; problem: string };

/** Prints taught under another rules version are left out: the features may have changed. */
export function loadPrints(store: SaveStore, rulesVersion: number): LoadedPrints {
  const text = store.getItem(PRINTS_KEY);
  if (text === null) return { ok: true, prints: [] };
  let d: PrintsData;
  try {
    d = JSON.parse(text) as PrintsData;
  } catch {
    return { ok: false, problem: 'not readable' };
  }
  const problem = check(d);
  if (problem) return { ok: false, problem };
  return { ok: true, prints: d.rulesVersion === rulesVersion ? d.prints : [] };
}

export function writePrints(store: SaveStore, prints: readonly VoicePrint[], rulesVersion: number): void {
  const data: PrintsData = { version: PRINTS_VERSION, rulesVersion, prints: [...prints] };
  store.setItem(PRINTS_KEY, JSON.stringify(data));
}

/** Keep the unreadable text under a second key, then start with no prints. */
export function setPrintsAside(store: SaveStore): void {
  const text = store.getItem(PRINTS_KEY);
  if (text !== null) store.setItem(PRINTS_ASIDE_KEY, text);
  store.setItem(PRINTS_KEY, JSON.stringify({ version: PRINTS_VERSION, rulesVersion: 0, prints: [] }));
}
