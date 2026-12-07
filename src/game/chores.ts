// Daily chores (P6.S3, D-024): three a day, rolled from the date with a seeded generator, so the
// same day always gives the same chores and nothing hidden is random (GAME-01). A chore is a
// short cast with an element, a vessel or both; it pays ember dust by the cast's band. The day
// comes in from the edge (the screen reads the clock); these functions never read it.
// Some days one chore is a small creature (P6.S4), fought with the Prologue's turn rules.
import towerData from '../data/tower.json';
import { defaultLexicon } from '../engine/casting/index.ts';
import type { Band, CastResult } from '../engine/casting/index.ts';
import { checkEnemy, prologue } from './prologue.ts';
import type { Enemy, FightData, PrologueData } from './prologue.ts';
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
  /** A creature chore: the id of the creature to put out, fought rather than cast once. */
  creature?: string;
}

/** A small creature that sometimes takes one of the day's chores (P6.S4). */
export interface Creature {
  id: string;
  title: string;
  text: string;
  /** Maren's line once it is put out. */
  after: string;
  /** Paid on top of the finishing cast's band. */
  bonusDust: number;
  enemy: Enemy;
  /** Lines that name this creature; the rest come from the Prologue's fight text. */
  fightText: Partial<PrologueData['fightText']>;
}

export interface ChoreRules {
  perDay: number;
  dustByBand: Record<Band, number>;
  /** {dust} the dust paid, {ask} what the chore asks for. */
  lines: Record<'done' | 'wrong' | 'fizzled' | 'already', string>;
  list: Chore[];
  /** The odds, 0 to 1, that a day's last chore is a creature. */
  creatureChance: number;
  creatures: Creature[];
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
  const p = r.creatureChance;
  if (typeof p !== 'number' || !(p >= 0 && p <= 1)) fail('creatureChance must be 0 to 1');
  if (!Array.isArray(r.creatures)) fail('creatures must be a list');
  for (const c of r.creatures) {
    if (!isText(c.id) || ids.has(`creature:${c.id}`)) fail(`creature id ${c.id}`);
    ids.add(`creature:${c.id}`);
    if (!isText(c.title) || !isText(c.text) || !isText(c.after)) fail(`creature ${c.id} text`);
    if (!isCount(c.bonusDust)) fail(`creature ${c.id} bonusDust`);
    checkEnemy(c.enemy, words);
    for (const [k, v] of Object.entries(c.fightText ?? {}))
      if (!(k in prologue.fightText) || !isText(v)) fail(`creature ${c.id} fightText.${k}`);
  }
  return r;
}

export const choreRules = parseChores(towerData.chores, new Set(defaultLexicon.words.keys()));

/** The chores a player can do: every word it names is known. */
function possible(t: Tower, rules: ChoreRules): Chore[] {
  return rules.list.filter((c) => [c.element, c.form].every((w) => w === undefined || isKnown(t, w)));
}

/** A creature as a chore in the day's list. */
export const creatureChore = (c: Creature): Chore => ({
  id: `creature:${c.id}`,
  title: c.title,
  text: c.text,
  creature: c.id,
});

/** The creature a chore names, if it is a creature chore. */
export function creatureOf(chore: Chore, rules = choreRules): Creature | undefined {
  return chore.creature ? rules.creatures.find((c) => c.id === chore.creature) : undefined;
}

/**
 * Today's chores: perDay of the possible ones, in an order seeded by the day. On some days
 * (creatureChance, rolled from its own seed so the other picks never move) the last one is a creature.
 */
export function choresFor(day: string, t: Tower, rules = choreRules): Chore[] {
  const list = pick(possible(t, rules), rules.perDay, seeded(hashSeed(`chores:${day}`)));
  const roll = seeded(hashSeed(`creature:${day}`));
  if (list.length > 0 && rules.creatures.length > 0 && roll() < rules.creatureChance)
    list[list.length - 1] = creatureChore(rules.creatures[Math.floor(roll() * rules.creatures.length)]);
  return list;
}

/** A creature's fight: the Prologue's player rules, the creature's own numbers and lines. */
export function fightFor(c: Creature, data: FightData = prologue): FightData {
  return { player: data.player, enemy: c.enemy, fightText: { ...data.fightText, ...c.fightText } };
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
  return pay(t, day, chore.id, rules.dustByBand[result.band]);
}

function pay(t: Tower, day: string, id: string, dust: number) {
  return {
    tower: { ...t, dust: t.dust + dust, chores: { day, done: [...doneOn(t, day), id] } },
    verdict: 'done' as const,
    dust,
  };
}

/** A creature put out: dust by the finishing cast's band plus the creature's bonus, once a day. */
export function winCreature(
  t: Tower,
  day: string,
  chore: Chore,
  finishing: Band,
  rules = choreRules,
): { tower: Tower; verdict: 'done' | 'already'; dust: number } {
  const c = creatureOf(chore, rules);
  if (!c) throw new Error(`chores: ${chore.id} is not a creature chore`);
  if (doneOn(t, day).includes(chore.id)) return { tower: t, verdict: 'already', dust: 0 };
  return pay(t, day, chore.id, rules.dustByBand[finishing] + c.bonusDust);
}

/** What a chore asks for, in words: "Ignis in Unda", "Lux, any vessel", "any heart in Murus". */
export function askFor(chore: Chore): string {
  const name = (id: string) => defaultLexicon.words.get(id)?.name ?? id;
  const c = creatureOf(chore);
  if (c) return `a fight: ${c.enemy.name}`;
  if (chore.element && chore.form) return `${name(chore.element)} in ${name(chore.form)}`;
  if (chore.element) return `${name(chore.element)}, any vessel`;
  if (chore.form) return `any heart in ${name(chore.form)}`;
  return 'any spell';
}
