// Check the wand data at load (GAME-04: gestures are data, not code).
import type { WandSet } from './types.ts';

export function parseWandSet(raw: unknown): WandSet {
  const d = raw as WandSet;
  if (!d || typeof d.rulesVersion !== 'number' || !Array.isArray(d.gestures) || d.gestures.length === 0)
    throw new Error('wand: data needs rulesVersion and gestures');
  if (!(d.wandLengthCm > 0)) throw new Error('wand: wandLengthCm must be above 0');
  const words = new Set<string>();
  for (const g of d.gestures) {
    if (!g.word || !g.motion || !g.hint) throw new Error('wand: each gesture needs word, motion and hint');
    if (words.has(g.word)) throw new Error(`wand: gesture "${g.word}" twice`);
    words.add(g.word);
    if (!Array.isArray(g.points) || g.points.length < 2)
      throw new Error(`wand: "${g.word}" needs 2 or more points`);
    if (!(g.durationMs[0] > 0 && g.durationMs[1] > g.durationMs[0]))
      throw new Error(`wand: "${g.word}" duration band`);
  }
  return d;
}
