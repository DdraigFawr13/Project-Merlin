// The one function that turns a graded cast into an outcome. Preview and commit both call it
// (GAME-02). Pure and deterministic: no randomness, no clock, no story state (GAME-01).
import type { Cast, CastContext, CastResult, Fault, Lexicon, Spell, Word } from './types.ts';
import { STRONG_FROM, UNKNOWN_WORD_MANA_FACTOR, band, potency } from './rules.ts';

/** Grammar: Element, Form, optional Target, optional Power, in that order, each at most once. */
const ORDER = ['element', 'form', 'target', 'power'] as const;

function parseSpell(words: readonly Word[]): Spell | null {
  const found: Partial<Record<(typeof ORDER)[number], Word>> = {};
  let last = -1;
  for (const w of words) {
    const at = ORDER.indexOf(w.slot);
    if (at <= last) return null; // out of order or repeated slot (fusion comes later)
    found[w.slot] = w;
    last = at;
  }
  if (!found.element || !found.form) return null;
  const spell: Spell = {
    element: found.element.id,
    form: found.form.id,
    name: words.map((w) => w.name).join(' '),
  };
  if (found.target) spell.target = found.target.id;
  if (found.power) spell.power = found.power.id;
  return spell;
}

/** Mana depends only on the words used, never on the grade. */
function manaCost(words: readonly Word[]): number {
  let sum = 0;
  let multiplier = 1;
  for (const w of words) {
    if (w.slot === 'power') multiplier *= w.costMultiplier;
    else sum += w.mana;
  }
  return sum * multiplier;
}

function checkGrade(grade: number, word: string): void {
  if (!Number.isFinite(grade) || grade < 0 || grade > 100) {
    throw new Error(`cast: grade for "${word}" must be 0 to 100, got ${grade}`);
  }
}

/** Largest cost first; ties go to the earlier word, then the earlier segment, then the code. */
function compareFaults(a: Fault, b: Fault): number {
  return (
    b.cost - a.cost ||
    a.wordIndex - b.wordIndex ||
    (a.segment ?? -1) - (b.segment ?? -1) ||
    (a.code < b.code ? -1 : a.code > b.code ? 1 : 0)
  );
}

/**
 * The spell's grade (D-020): the mean of its word grades, with the weakest word counted for
 * `weakestWeight` of the whole, so one sloppy rune cannot hide behind good ones. Below
 * `strongNeedsEach` on any word the spell cannot be Strong, so its grade stops just under Strong.
 */
export function spellGrade(grades: readonly number[], lexicon: Lexicon): number {
  if (grades.length === 0) return 0;
  const { weakestWeight, strongNeedsEach } = lexicon.spellGrade;
  const mean = grades.reduce((s, g) => s + g, 0) / grades.length;
  const weakest = Math.min(...grades);
  const grade = Math.round((1 - weakestWeight) * mean + weakestWeight * weakest);
  return weakest < strongNeedsEach ? Math.min(grade, STRONG_FROM - 1) : grade;
}

export function resolveCast(cast: Cast, lexicon: Lexicon, ctx: CastContext = {}): CastResult {
  const words = cast.words.map((wc) => {
    const word = lexicon.words.get(wc.word);
    if (!word) throw new Error(`cast: "${wc.word}" is not in the lexicon`);
    checkGrade(wc.grade, wc.word);
    return word;
  });

  // Partly known words cast at a reduced grade (CONCEPT "Spell grammar"): the cost is a fault of
  // its own, so the mentor names it when it is the largest (D-013, proposed).
  const partly = (id: string) => ctx.partlyKnown?.has(id) === true && lexicon.partlyKnownCost > 0;
  const graded = cast.words.map((wc) =>
    partly(wc.word)
      ? {
          ...wc,
          grade: Math.max(0, wc.grade - lexicon.partlyKnownCost),
          faults: [...(wc.faults ?? []), { code: 'partly-known', cost: lexicon.partlyKnownCost }],
        }
      : wc,
  );

  const faults: Fault[] = graded
    .flatMap((wc, wordIndex) => (wc.faults ?? []).map((f) => ({ ...f, wordIndex, word: wc.word })))
    .sort(compareFaults);

  const grade = spellGrade(
    graded.map((wc) => wc.grade),
    lexicon,
  );

  const spell = parseSpell(words);
  const knows = (id: string) => ctx.known!.has(id) || ctx.partlyKnown?.has(id) === true;
  const unknown = ctx.known ? words.some((w) => !knows(w.id)) : false;
  let mana = manaCost(words);
  if (unknown) mana *= UNKNOWN_WORD_MANA_FACTOR;

  const gradeBand = band(grade);
  const fizzleReason = !spell
    ? 'grammar'
    : unknown
      ? 'unknown-word'
      : gradeBand === 'fizzle'
        ? 'grade'
        : null;

  let p = 0;
  if (spell && fizzleReason === null) {
    const form = lexicon.words.get(spell.form);
    const power = spell.power ? lexicon.words.get(spell.power) : undefined;
    p = potency({
      base: form?.slot === 'form' ? form.base : 0,
      power: power?.slot === 'power' ? power.potencyMultiplier : 1,
      grade,
      perks: (ctx.perks ?? []).reduce((s, x) => s + x, 0),
      affinity: ctx.affinity?.[spell.element] ?? 1,
    });
  }

  return {
    rulesVersion: lexicon.rulesVersion,
    spell,
    grade,
    band: fizzleReason ? 'fizzle' : gradeBand,
    fizzled: fizzleReason !== null,
    fizzleReason,
    critical: fizzleReason === null && gradeBand === 'strong',
    faults,
    primaryFault: faults[0] ?? null,
    potency: p,
    mana,
  };
}
