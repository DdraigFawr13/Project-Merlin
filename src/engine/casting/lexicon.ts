// Loads and checks the word data (GAME-04: words are JSON data, not code).
import type { Lexicon, Word } from './types.ts';

const SLOTS = new Set(['element', 'form', 'target', 'power']);

function num(entry: Record<string, unknown>, key: string, where: string): number {
  const v = entry[key];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
    throw new Error(`lexicon: ${where} needs a non-negative number "${key}"`);
  }
  return v;
}

export function parseLexicon(raw: unknown): Lexicon {
  if (typeof raw !== 'object' || raw === null) throw new Error('lexicon: not an object');
  const data = raw as Record<string, unknown>;
  if (!Number.isInteger(data.rulesVersion)) throw new Error('lexicon: rulesVersion must be an integer');
  if (!Array.isArray(data.words)) throw new Error('lexicon: words must be an array');
  const words = new Map<string, Word>();
  data.words.forEach((item: unknown, i: number) => {
    if (typeof item !== 'object' || item === null) throw new Error(`lexicon: word ${i} is not an object`);
    const e = item as Record<string, unknown>;
    const { id, name, slot } = e;
    if (typeof id !== 'string' || id === '') throw new Error(`lexicon: word ${i} needs an id`);
    const where = `word "${id}"`;
    if (typeof name !== 'string' || name === '') throw new Error(`lexicon: ${where} needs a name`);
    if (typeof slot !== 'string' || !SLOTS.has(slot)) throw new Error(`lexicon: ${where} has bad slot`);
    if (words.has(id)) throw new Error(`lexicon: ${where} is listed twice`);
    let word: Word;
    if (slot === 'power') {
      word = {
        id,
        name,
        slot,
        costMultiplier: num(e, 'costMultiplier', where),
        potencyMultiplier: num(e, 'potencyMultiplier', where),
      };
    } else if (slot === 'form') {
      word = { id, name, slot, mana: num(e, 'mana', where), base: num(e, 'base', where) };
    } else {
      word = { id, name, slot: slot as 'element' | 'target', mana: num(e, 'mana', where) };
    }
    words.set(id, word);
  });
  // Optional so a lexicon without partly known words needs no entry; 0 then means no cost.
  const partlyKnownCost = data.partlyKnownCost === undefined ? 0 : num(data, 'partlyKnownCost', 'lexicon');
  if (partlyKnownCost > 100) throw new Error('lexicon: partlyKnownCost must be 0 to 100');
  // Optional: left out, the spell's grade is the plain mean of its words (D-010).
  const sg = (data.spellGrade ?? {}) as Record<string, unknown>;
  const spellGrade = {
    weakestWeight: sg.weakestWeight === undefined ? 0 : num(sg, 'weakestWeight', 'spellGrade'),
    strongNeedsEach: sg.strongNeedsEach === undefined ? 0 : num(sg, 'strongNeedsEach', 'spellGrade'),
  };
  if (spellGrade.weakestWeight > 1) throw new Error('lexicon: spellGrade.weakestWeight must be 0 to 1');
  if (spellGrade.strongNeedsEach > 100)
    throw new Error('lexicon: spellGrade.strongNeedsEach must be 0 to 100');
  const orderCost = data.orderCost === undefined ? 0 : num(data, 'orderCost', 'lexicon');
  if (orderCost > 100) throw new Error('lexicon: orderCost must be 0 to 100');
  return { rulesVersion: data.rulesVersion as number, words, partlyKnownCost, spellGrade, orderCost };
}
