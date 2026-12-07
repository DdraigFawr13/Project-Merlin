// The one function that turns a graded cast into an outcome. Preview and commit both call it
// (GAME-02). Pure and deterministic: no randomness, no clock, no story state (GAME-01).
import type { Cast, CastContext, CastResult, Fault, Lexicon, Spell, Word } from './types.ts';
import { STRONG_FROM, UNKNOWN_WORD_MANA_FACTOR, band, potency } from './rules.ts';

/**
 * Grammar (D-020): one Element (the heart) and one Form (the vessel), with an optional Target and
 * Power, each at most once. The same grammar for runes, words and motions. A missing heart or
 * vessel, or a repeated part, is no spell (fusion comes later). Parts out of the order Element,
 * Form, Target, Power still make the spell; `outOfTurn` is the first word that came before its
 * turn, for a graded "spell-order" fault.
 */
const ORDER = ['element', 'form', 'target', 'power'] as const;

function parseSpell(words: readonly Word[]): { spell: Spell; outOfTurn: number } | null {
  const found: Partial<Record<(typeof ORDER)[number], Word>> = {};
  for (const w of words) {
    if (found[w.slot]) return null;
    found[w.slot] = w;
  }
  if (!found.element || !found.form) return null;
  const sorted = ORDER.filter((s) => found[s]).map((s) => found[s]!);
  const spell: Spell = {
    element: found.element.id,
    form: found.form.id,
    name: sorted.map((w) => w.name).join(' '),
  };
  if (found.target) spell.target = found.target.id;
  if (found.power) spell.power = found.power.id;
  return { spell, outOfTurn: words.findIndex((w, i) => w !== sorted[i]) };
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

  const parsed = parseSpell(words);
  const spell = parsed?.spell ?? null;

  // Faults about the spell as a whole cost its grade, not a word's (D-020): parts out of turn, and
  // whatever the method's grader found about how the parts sit together (a heart off-centre).
  const spellFaults = [
    ...(parsed && parsed.outOfTurn >= 0 && lexicon.orderCost > 0
      ? [{ code: 'spell-order', cost: lexicon.orderCost, wordIndex: parsed.outOfTurn }]
      : []),
    ...(cast.faults ?? []).map((f) => {
      if (!Number.isInteger(f.wordIndex) || f.wordIndex < 0 || f.wordIndex >= words.length)
        throw new Error(`cast: spell fault "${f.code}" names no word`);
      return f;
    }),
  ];

  const faults: Fault[] = [
    ...graded.flatMap((wc, wordIndex) => (wc.faults ?? []).map((f) => ({ ...f, wordIndex, word: wc.word }))),
    ...spellFaults.map((f) => ({ ...f, word: words[f.wordIndex].id })),
  ].sort(compareFaults);

  const lost = spellFaults.reduce((s, f) => s + f.cost, 0);
  const grade = Math.max(
    0,
    spellGrade(
      graded.map((wc) => wc.grade),
      lexicon,
    ) - lost,
  );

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
