// Daily chores (P6.S3, D-024): three a day, rolled from the date with a seeded generator, so the
// same day always gives the same chores and nothing hidden is random (GAME-01). A chore is a
// short cast with an element, a vessel or both; it pays ember dust by the cast's band. The day
// comes in from the edge (the screen reads the clock); these functions never read it.
import towerData from '../data/tower.json';
import { defaultLexicon } from '../engine/casting/index.ts';
import type { Band, CastResult } from '../engine/casting/index.ts';
import { hashSeed, pick, seeded } from './seed.ts';
import { isKnown } from './tower.ts';
import type { Tower } from './tower.ts';

export interface Chore {
  id: string;
  title: string;
  text: string;
  /** The element it asks for; none means any. */
  element?: string;
  /** The vessel it asks for; none means any. */
  form?: string;
}

export interface ChoreRules {
  perDay: number;
  dustByBand: Record<Band, number>;
  /** {dust} the dust paid, {ask} what the chore asks for. */
  lines: Record<'done' | 'wrong' | 'fizzled' | 'already', string>;
  list: Chore[];
}

function fail(msg: string): never {
  throw new Error(`chores: ${msg}`);
}
const isText = (v: unknown) => typeof v === 'string' && v !== '';
const isCount = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0;

/** Check the rules at load; every word a chore names must be in the lexicon. */
export function parseChores(raw: unknown, words: ReadonlySet<string>): ChoreRules {
  const r = raw as ChoreRules;
  if (!r || typeof r !== 'object' || !isCount(r.perDay) || r.perDay < 1) fail('perDay');
  for (const b of ['fizzle', 'weak', 'sound', 'strong'] as const)
    if (!isCount(r.dustByBand?.[b])) fail(`dustByBand.${b}`);
  for (const k of ['done', 'wrong', 'fizzled', 'already'] as const)
    if (!isText(r.lines?.[k])) fail(`lines.${k}`);
  if (!Array.isArray(r.list) || r.list.length < r.perDay) fail('fewer chores than perDay');
  const ids = new Set<string>();
  for (const c of r.list) {
    if (!isText(c.id) || ids.has(c.id)) fail(`chore id ${c.id}`);
    ids.add(c.id);
    if (!isText(c.title) || !isText(c.text)) fail(`chore ${c.id} text`);
    for (const w of [c.element, c.form])
      if (w !== undefined && !words.has(w)) fail(`chore ${c.id} word ${w}`);
  }
  return r;
}

export const choreRules = parseChores(towerData.chores, new Set(defaultLexicon.words.keys()));

/** The chores a player can do: every word it names is known. */
function possible(t: Tower, rules: ChoreRules): Chore[] {
  return rules.list.filter((c) => [c.element, c.form].every((w) => w === undefined || isKnown(t, w)));
}

/** Today's chores: perDay of the possible ones, in an order seeded by the day. */
export function choresFor(day: string, t: Tower, rules = choreRules): Chore[] {
  return pick(possible(t, rules), rules.perDay, seeded(hashSeed(`chores:${day}`)));
}

/** Chores already done on this day. */
export function doneOn(t: Tower, day: string): readonly string[] {
  return t.chores.day === day ? t.chores.done : [];
}

export type ChoreVerdict = 'done' | 'wrong' | 'fizzled' | 'already';

/** Does a cast do the chore? It must hold, and match the element and vessel the chore names. */
export function judgeChore(chore: Chore, result: CastResult): Exclude<ChoreVerdict, 'already'> {
  if (result.fizzled || !result.spell) return 'fizzled';
  if (chore.element && result.spell.element !== chore.element) return 'wrong';
  if (chore.form && result.spell.form !== chore.form) return 'wrong';
  return 'done';
}

/** Do a chore with a cast: on success it is marked done for the day and pays dust by band. */
export function doChore(
  t: Tower,
  day: string,
  chore: Chore,
  result: CastResult,
  rules = choreRules,
): { tower: Tower; verdict: ChoreVerdict; dust: number } {
  if (doneOn(t, day).includes(chore.id)) return { tower: t, verdict: 'already', dust: 0 };
  const verdict = judgeChore(chore, result);
  if (verdict !== 'done') return { tower: t, verdict, dust: 0 };
  const dust = rules.dustByBand[result.band];
  return {
    tower: { ...t, dust: t.dust + dust, chores: { day, done: [...doneOn(t, day), chore.id] } },
    verdict,
    dust,
  };
}

/** What a chore asks for, in words: "Ignis in Unda", "Lux, any vessel", "any heart in Murus". */
export function askFor(chore: Chore): string {
  const name = (id: string) => defaultLexicon.words.get(id)?.name ?? id;
  if (chore.element && chore.form) return `${name(chore.element)} in ${name(chore.form)}`;
  if (chore.element) return `${name(chore.element)}, any vessel`;
  if (chore.form) return `any heart in ${name(chore.form)}`;
  return 'any spell';
}
