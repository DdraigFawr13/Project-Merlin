// The mage sheet (P1.S6): Precision, XP and level, mastery ranks per spell, and the dusk ritual's
// record. Pure and immutable: every function returns a new Progress and never reads the clock
// (GAME-01). Stats come only from measured casting (AGENTS.md "Project rules"); numbers are data
// in src/data/progress.json (GAME-04), all proposed (D-014).
import progressData from '../data/progress.json';
import type { Band, CastResult, Lexicon, Spell } from '../engine/casting/index.ts';

export interface MasteryRank {
  name: string;
  /** Strong casts of the spell needed to reach this rank. */
  strong: number;
  /** Potency bonus for that spell only, as a fraction (0.05 = +5%). */
  bonus: number;
}

export interface ProgressRules {
  rulesVersion: number;
  /** How many of the latest rune grades Precision averages. */
  precisionWindow: number;
  xp: {
    byBand: Record<Band, number>;
    /** XP for finishing a quest step the first time, by quest id. */
    quests: Record<string, number>;
    /** XP from level L to L+1 is levelStep x L. */
    levelStep: number;
  };
  /** Lowest first; the first needs 0 Strong casts. */
  mastery: MasteryRank[];
  dusk: {
    element: string;
    windowMinutes: number;
    xp: number;
    /** What the sheet says after a dusk cast, by verdict; {xp}, {opens} and {closes} are filled in. */
    text: Record<'kept' | 'already' | 'no-dusk' | 'outside' | 'not-lux' | 'fizzled', string>;
  };
}

export interface Progress {
  xp: number;
  /** The latest rune grades, oldest first, at most precisionWindow of them. */
  recent: number[];
  /** Every readable rune traced, for the sheet. */
  runes: number;
  /** Strong casts by spell key (element-form). */
  strong: Record<string, number>;
  /** Quest steps already rewarded. */
  quests: string[];
  dusk: { lastDay: string | null; kept: number };
}

function fail(msg: string): never {
  throw new Error(`progress: ${msg}`);
}
const isCount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Check the rules at load. */
export function parseRules(raw: unknown): ProgressRules {
  const r = raw as ProgressRules;
  if (!r || typeof r !== 'object' || !Number.isInteger(r.rulesVersion)) fail('bad rules');
  if (!Number.isInteger(r.precisionWindow) || r.precisionWindow < 1)
    fail('precisionWindow must be 1 or more');
  for (const b of ['fizzle', 'weak', 'sound', 'strong'] as const)
    if (!isCount(r.xp?.byBand?.[b])) fail(`xp.byBand.${b} missing`);
  for (const [id, xp] of Object.entries(r.xp.quests ?? {})) if (!isCount(xp)) fail(`quest ${id} xp`);
  if (!isCount(r.xp.levelStep) || r.xp.levelStep <= 0) fail('levelStep must be above 0');
  const m = r.mastery;
  if (!Array.isArray(m) || m.length === 0 || m[0].strong !== 0) fail('mastery must start at 0 Strong casts');
  m.forEach((rank, i) => {
    if (typeof rank.name !== 'string' || !isCount(rank.strong) || !isCount(rank.bonus)) fail(`rank ${i}`);
    if (i > 0 && rank.strong <= m[i - 1].strong) fail('mastery ranks must need more Strong casts each');
  });
  const d = r.dusk;
  if (!d || typeof d.element !== 'string' || !isCount(d.windowMinutes) || !isCount(d.xp)) fail('bad dusk');
  for (const k of ['kept', 'already', 'no-dusk', 'outside', 'not-lux', 'fizzled'] as const)
    if (typeof d.text?.[k] !== 'string' || d.text[k] === '') fail(`dusk.text.${k} missing`);
  return r;
}

export const progressRules = parseRules(progressData);

export function newProgress(): Progress {
  return { xp: 0, recent: [], runes: 0, strong: {}, quests: [], dusk: { lastDay: null, kept: 0 } };
}

// ---- Precision -------------------------------------------------------------------------------

/** Rolling average of the latest rune grades, whole number; null before the first rune. */
export function precision(p: Progress): number | null {
  if (p.recent.length === 0) return null;
  return Math.round(p.recent.reduce((s, g) => s + g, 0) / p.recent.length);
}

/** Record readable runes' own grades (the tracing, before any partly-known cost). */
export function recordRunes(p: Progress, grades: readonly number[], rules = progressRules): Progress {
  if (grades.length === 0) return p;
  for (const g of grades) if (!Number.isFinite(g) || g < 0 || g > 100) fail(`rune grade ${g}`);
  const recent = [...p.recent, ...grades].slice(-rules.precisionWindow);
  return { ...p, recent, runes: p.runes + grades.length };
}

// ---- XP and level ----------------------------------------------------------------------------

export interface Level {
  level: number;
  /** XP earned inside this level. */
  into: number;
  /** XP this level needs in all. */
  needs: number;
}

export function levelOf(xp: number, rules = progressRules): Level {
  let level = 1;
  let left = xp;
  while (left >= rules.xp.levelStep * level) {
    left -= rules.xp.levelStep * level;
    level += 1;
  }
  return { level, into: left, needs: rules.xp.levelStep * level };
}

/** One practised rune: its grade counts toward Precision and earns XP by its band. */
export function recordPractice(p: Progress, grade: number, band: Band, rules = progressRules): Progress {
  const q = recordRunes(p, [grade], rules);
  return { ...q, xp: q.xp + rules.xp.byBand[band] };
}

// ---- Mastery ---------------------------------------------------------------------------------

/** Mastery is per spell: element and form. The power word changes cost and strength, not the spell. */
export function spellKey(spell: Pick<Spell, 'element' | 'form'>): string {
  return `${spell.element}-${spell.form}`;
}

export interface Rank extends MasteryRank {
  /** Strong casts so far. */
  count: number;
  /** The next rank, or null at the top. */
  next: MasteryRank | null;
}

export function rankOf(p: Progress, key: string, rules = progressRules): Rank {
  const count = p.strong[key] ?? 0;
  let at = 0;
  rules.mastery.forEach((r, i) => {
    if (count >= r.strong) at = i;
  });
  return { ...rules.mastery[at], count, next: rules.mastery[at + 1] ?? null };
}

/** The potency bonus a spell's mastery rank gives that spell only. */
export function masteryBonus(
  p: Progress,
  spell: Pick<Spell, 'element' | 'form'>,
  rules = progressRules,
): number {
  return rankOf(p, spellKey(spell), rules).bonus;
}

/**
 * One cast spell: its runes' grades count toward Precision, the cast earns XP by its band, and a
 * Strong cast counts toward the spell's mastery rank (CONCEPT "Grade bands").
 */
export function recordSpell(
  p: Progress,
  result: CastResult,
  runeGrades: readonly number[],
  rules = progressRules,
): Progress {
  const q = recordRunes(p, runeGrades, rules);
  const strong = { ...q.strong };
  if (result.critical && result.spell) {
    const key = spellKey(result.spell);
    strong[key] = (strong[key] ?? 0) + 1;
  }
  return { ...q, xp: q.xp + rules.xp.byBand[result.band], strong };
}

/** A quest step finished: its XP is paid the first time only. Unknown ids earn nothing. */
export function recordQuest(p: Progress, id: string, rules = progressRules): Progress {
  const xp = rules.xp.quests[id];
  if (xp === undefined || p.quests.includes(id)) return p;
  return { ...p, xp: p.xp + xp, quests: [...p.quests, id] };
}

/** Every spell the lexicon can make (each element with each form), with its rank, for the sheet. */
export function masteryTable(
  p: Progress,
  lexicon: Lexicon,
  rules = progressRules,
): { key: string; name: string; rank: Rank }[] {
  const words = [...lexicon.words.values()];
  const elements = words.filter((w) => w.slot === 'element');
  const forms = words.filter((w) => w.slot === 'form');
  return elements.flatMap((e) =>
    forms.map((f) => {
      const key = spellKey({ element: e.id, form: f.id });
      return { key, name: `${e.name} ${f.name}`, rank: rankOf(p, key, rules) };
    }),
  );
}

/** Fill {name} slots in a line of sheet text. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}
