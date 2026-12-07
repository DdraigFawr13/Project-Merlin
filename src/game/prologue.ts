// The Prologue (P1.S5): three authored scenes and the Ash Wraith fight. Every outcome comes from
// the rune reader and the casting engine; this module only strings them into scenes and turns,
// and the UI only shows what it returns (GAME-02). Pure: no clock, no randomness (GAME-01).
import prologueData from '../data/prologue.json';
import { defaultLexicon, resolveCast } from '../engine/casting/index.ts';
import type { CastContext, CastResult, Spell, SpellFaultInput } from '../engine/casting/index.ts';
import { defaultReader } from '../engine/runes/index.ts';
import { defaultRuneSet, heartOffCentre, settleMark, vesselFrame } from '../engine/runes/index.ts';
import type { Point, RuneReader, RuneReading, RuneTemplate, RuneTrace } from '../engine/runes/index.ts';
import { buildReplay, defaultMentor, say } from '../mentor/index.ts';
import type { MentorLine, Replay } from '../mentor/index.ts';

export interface Teaches {
  known: string[];
  partlyKnown: string[];
}

export interface CastStep {
  kind: 'cast';
  prompt: string;
  /** Elements that count as success. */
  accepts: string[];
  success: string[];
  retry: string;
  /** The non-magical way through (CONCEPT "Story and quests"). */
  other: { label: string; text: string[] };
}

export interface Scene {
  id: string;
  title: string;
  text: string[];
  /** Words learnt on entering the scene. */
  teaches?: Teaches;
  step: CastStep | { kind: 'fight' };
}

export interface EnemyMove {
  name: string;
  /** Shown before the player casts, so the next move is telegraphed. */
  tell: string;
  damage: number;
}

export interface Enemy {
  id: string;
  name: string;
  hp: number;
  lore: string[];
  /** By element: 0 immune, 1 neutral, 2 weak (CONCEPT "Spell grammar"). */
  affinity: Record<string, number>;
  /** Used in turn, round and round. */
  moves: EnemyMove[];
}

export interface PrologueData {
  rulesVersion: number;
  start: Teaches;
  player: { hp: number; mana: number; manaPerTurn: number; breath: number };
  scenes: Scene[];
  enemy: Enemy;
  fightText: Record<
    'hit' | 'immune' | 'fizzle' | 'noMana' | 'breath' | 'enemyHits' | 'enemyWaits' | 'breathLabel',
    string
  >;
  victory: string[];
  defeat: string[];
}

function fail(msg: string): never {
  throw new Error(`prologue: ${msg}`);
}

const isText = (v: unknown) => typeof v === 'string' && v !== '';
const isTextList = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every(isText);
const isCount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Check an enemy's data: numbers, lore, moves, and that every affinity names a lexicon word. */
export function checkEnemy(e: Enemy, words: ReadonlySet<string>): Enemy {
  if (!e || !isText(e.name) || !isCount(e.hp) || e.hp <= 0 || !isTextList(e.lore)) fail('bad enemy');
  for (const [w, a] of Object.entries(e.affinity ?? {})) {
    if (!words.has(w)) fail(`enemy affinity names "${w}", which is not in the lexicon`);
    if (!isCount(a)) fail(`enemy affinity for "${w}" must be 0 or more`);
  }
  if (!Array.isArray(e.moves) || e.moves.length === 0) fail('enemy needs moves');
  for (const m of e.moves)
    if (!isText(m.name) || !isText(m.tell) || !isCount(m.damage)) fail('bad enemy move');
  return e;
}

/** Check the Prologue data at load, including that every word it names is in the lexicon. */
export function parsePrologue(raw: unknown, words: ReadonlySet<string>): PrologueData {
  const d = raw as PrologueData;
  if (!d || typeof d !== 'object') fail('not an object');
  if (!Number.isInteger(d.rulesVersion)) fail('rulesVersion must be an integer');
  const checkWords = (list: unknown, where: string) => {
    if (!Array.isArray(list)) fail(`${where} must be a list`);
    for (const w of list) if (!words.has(w)) fail(`${where} names "${w}", which is not in the lexicon`);
  };
  const checkTeaches = (t: Teaches, where: string) => {
    checkWords(t.known, `${where}.known`);
    checkWords(t.partlyKnown, `${where}.partlyKnown`);
  };
  checkTeaches(d.start, 'start');
  const p = d.player;
  if (!p || ![p.hp, p.mana, p.manaPerTurn, p.breath].every(isCount) || p.hp <= 0) fail('bad player numbers');
  if (!Array.isArray(d.scenes) || d.scenes.length === 0) fail('needs scenes');
  d.scenes.forEach((s, i) => {
    const where = `scene ${i}`;
    if (!isText(s.id) || !isText(s.title) || !isTextList(s.text)) fail(`${where} needs id, title and text`);
    if (s.teaches) checkTeaches(s.teaches, `${where}.teaches`);
    if (s.step.kind === 'cast') {
      const st = s.step;
      checkWords(st.accepts, `${where}.accepts`);
      if (!isText(st.prompt) || !isTextList(st.success) || !isText(st.retry)) fail(`${where} cast step text`);
      if (!st.other || !isText(st.other.label) || !isTextList(st.other.text))
        fail(`${where} needs another way`);
    } else if (s.step.kind !== 'fight') fail(`${where} has an unknown step`);
  });
  if (d.scenes[d.scenes.length - 1].step.kind !== 'fight') fail('the last scene must be the fight');
  checkEnemy(d.enemy, words);
  for (const k of [
    'hit',
    'immune',
    'fizzle',
    'noMana',
    'breath',
    'enemyHits',
    'enemyWaits',
    'breathLabel',
  ] as const)
    if (!isText(d.fightText?.[k])) fail(`fightText.${k} missing`);
  if (!isTextList(d.victory) || !isTextList(d.defeat)) fail('needs victory and defeat text');
  return d;
}

export const prologue = parsePrologue(prologueData, new Set(defaultLexicon.words.keys()));

// ---- Knowledge -------------------------------------------------------------------------------

/** Learn a scene's words. A fully known word is no longer partly known; partly never downgrades. */
export function learn(k: Teaches, t: Teaches | undefined): Teaches {
  if (!t) return k;
  const known = [...new Set([...k.known, ...t.known])];
  const partlyKnown = [...new Set([...k.partlyKnown, ...t.partlyKnown])].filter((w) => !known.includes(w));
  return { known, partlyKnown };
}

/** What the player knows on reaching scene `index` (the start plus every scene up to it). */
export function knowledgeAt(data: PrologueData, index: number): Teaches {
  return data.scenes
    .slice(0, index + 1)
    .reduce((k, s) => learn(k, s.teaches), learn({ known: [], partlyKnown: [] }, data.start));
}

// ---- One spell from several runes --------------------------------------------------------------

export interface TracedRune {
  trace: RuneTrace;
  reading: RuneReading;
  template: RuneTemplate;
}

/** Read one traced rune. Unreadable returns Maren's retrace line and no rune. */
export function readRune(
  trace: RuneTrace,
  reader: RuneReader = defaultReader,
): { rune: TracedRune; line: null } | { rune: null; line: MentorLine } {
  const reading = reader.read(trace);
  const template = reading.cast ? reader.set.runes.find((r) => r.word === reading.word) : undefined;
  if (!reading.cast || !template) {
    const drawnStrokes = trace.strokes.filter((s) => s.length > 0).length;
    return { rune: null, line: say({ template: null, fault: null, drawnStrokes }, defaultMentor) };
  }
  return { rune: { trace, reading, template }, line: null };
}

export interface SpellOutcome {
  result: CastResult;
  line: MentorLine;
  /** The rune the line is about: the one with the named fault, else the first. */
  runeIndex: number;
  replay: Replay;
  /** Each rune's own tracing grade, before any partly-known cost: what Precision averages. */
  runeGrades: number[];
  /** The runes' words in drawn order, for the combined spell circle (D-017). */
  words: string[];
  /** The player's own ink laid into the vessel's frame, for the spell circle (D-020); null with no vessel. */
  ink: SpellInk[] | null;
}

/** One part of a heart-and-vessel spell, in the vessel template's 0-100 units. */
export interface SpellInk {
  role: 'heart' | 'vessel' | 'mark';
  strokes: Point[][];
}

/** The part a rune plays in a heart-and-vessel spell (D-020): an element is a heart, a form its vessel, the rest marks. */
export function roleOf(word: string): SpellInk['role'] {
  const slot = defaultLexicon.words.get(word)?.slot;
  return slot === 'element' ? 'heart' : slot === 'form' ? 'vessel' : 'mark';
}

/** A rune's slot in the grammar, for where its mark settles on the ring. */
export const slotOf = (word: string) => defaultLexicon.words.get(word)?.slot ?? 'power';

const inked = (r: TracedRune) => r.trace.strokes.filter((s) => s.length > 0);

/**
 * The spell drawn from the player's own ink (D-020): the first vessel sets the frame, hearts and
 * vessels keep the place they were drawn in, and each mark shrinks into its notch on the ring.
 */
export function spellInk(runes: readonly TracedRune[]): SpellInk[] | null {
  const vessel = runes.find((r) => roleOf(r.template.word) === 'vessel');
  if (!vessel) return null;
  const frame = vesselFrame(inked(vessel), vessel.template);
  return runes.map((r) => {
    const role = roleOf(r.template.word);
    if (role !== 'mark') return { role, strokes: inked(r).map((s) => s.map(frame.toBox)) };
    const m = settleMark(inked(r), slotOf(r.template.word));
    const at = (p: Point) => ({
      x: m.to.x + (p.x - m.from.x) * m.scale,
      y: m.to.y + (p.y - m.from.y) * m.scale,
    });
    return { role, strokes: inked(r).map((s) => s.map(at)) };
  });
}

/** How the traced parts sit together (D-020): a heart off the vessel's centre costs points. */
export function compositionFaults(runes: readonly TracedRune[]): SpellFaultInput[] {
  const heart = runes.findIndex((r) => roleOf(r.template.word) === 'heart');
  const vessel = runes.find((r) => roleOf(r.template.word) === 'vessel');
  if (heart < 0 || !vessel) return [];
  const frame = vesselFrame(inked(vessel), vessel.template);
  const cost = heartOffCentre(inked(runes[heart]), frame, defaultRuneSet.compose);
  return cost > 0 ? [{ code: 'heart-off-centre', cost, wordIndex: heart }] : [];
}

/**
 * Resolve runes read one after another as one spell, with Maren's one line and the replay.
 * `bonusFor` gives the spell's mastery bonus (P1.S6): once the words name a spell that casts, it
 * is resolved again with the bonus as a perk, so only potency changes, never grade or mana.
 */
export function castSpell(
  runes: readonly TracedRune[],
  ctx: CastContext,
  bonusFor?: (spell: Spell) => number,
): SpellOutcome {
  if (runes.length === 0) throw new Error('prologue: a spell needs at least one rune');
  const cast = { words: runes.map((r) => r.reading.cast!), faults: compositionFaults(runes) };
  let result = resolveCast(cast, defaultLexicon, ctx);
  const bonus = result.spell && !result.fizzled && bonusFor ? bonusFor(result.spell) : 0;
  if (bonus > 0) result = resolveCast(cast, defaultLexicon, { ...ctx, perks: [...(ctx.perks ?? []), bonus] });
  const fault = result.primaryFault;
  // Unknown words come first: name the first rune the caster does not know, with no fault.
  const unknownAt =
    result.fizzleReason === 'unknown-word'
      ? runes.findIndex((r) => !ctx.known?.has(r.template.word) && !ctx.partlyKnown?.has(r.template.word))
      : -1;
  const runeIndex = unknownAt >= 0 ? unknownAt : (fault?.wordIndex ?? 0);
  const named = unknownAt >= 0 ? null : fault;
  const rune = runes[runeIndex];
  const line = say(
    {
      template: rune.template,
      fault: named,
      drawnStrokes: rune.trace.strokes.filter((s) => s.length > 0).length,
      fizzleReason: result.fizzleReason,
    },
    defaultMentor,
  );
  return {
    result,
    line,
    runeIndex,
    replay: buildReplay(
      rune.trace,
      rune.template,
      named,
      result.faults.filter((f) => f.wordIndex === runeIndex),
      defaultMentor,
    ),
    runeGrades: runes.map((r) => r.reading.cast!.grade),
    words: runes.map((r) => r.template.word),
    ink: spellInk(runes),
  };
}

export function castContext(k: Teaches, affinity?: Record<string, number>): CastContext {
  return { known: new Set(k.known), partlyKnown: new Set(k.partlyKnown), affinity };
}

/** A scene's cast step: success when the spell casts and its element is one the scene accepts. */
export function sceneCastSucceeds(step: CastStep, result: CastResult): boolean {
  return !result.fizzled && result.spell !== null && step.accepts.includes(result.spell.element);
}

// ---- The fight -------------------------------------------------------------------------------

/** What a fight needs: the Prologue's Wraith, or a chore's creature with the same player rules. */
export type FightData = Pick<PrologueData, 'player' | 'enemy' | 'fightText'>;

export interface FightState {
  turn: number;
  hp: number;
  mana: number;
  enemyHp: number;
  outcome: 'won' | 'lost' | null;
  /** What happened on the last turn, in order. */
  log: string[];
}

export type FightAction = { kind: 'cast'; result: CastResult } | { kind: 'breath' };

function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}

export function startFight(data: FightData = prologue): FightState {
  return {
    turn: 0,
    hp: data.player.hp,
    mana: data.player.mana,
    enemyHp: data.enemy.hp,
    outcome: null,
    log: [],
  };
}

/** The move the enemy will make this turn, telegraphed before the player acts. */
export function nextMove(state: FightState, data: FightData = prologue): EnemyMove {
  return data.enemy.moves[state.turn % data.enemy.moves.length];
}

/**
 * One turn: the player's action, then (if the enemy still stands) its telegraphed move, then mana
 * comes back, never above the starting pool. A cast the player cannot pay for is refused and the
 * turn does not pass.
 * Damage dealt is the spell's potency rounded to a whole number (D-013, proposed).
 */
export function fightTurn(state: FightState, action: FightAction, data: FightData = prologue): FightState {
  if (state.outcome) return state;
  const t = data.fightText;
  const log: string[] = [];
  let { hp, mana, enemyHp } = state;
  if (action.kind === 'breath') {
    const gained = Math.min(data.player.mana, mana + data.player.breath) - mana;
    mana += gained;
    log.push(fill(t.breath, { mana: gained }));
  } else {
    const r = action.result;
    const spell = r.spell?.name ?? 'that spell';
    if (r.mana > mana) return { ...state, log: [fill(t.noMana, { spell })] };
    mana -= r.mana;
    const damage = Math.round(r.potency);
    if (r.fizzled) log.push(t.fizzle);
    else if (damage <= 0) log.push(fill(t.immune, { spell }));
    else {
      enemyHp = Math.max(0, enemyHp - damage);
      log.push(fill(t.hit, { spell, damage }));
    }
  }
  if (enemyHp <= 0) return { turn: state.turn + 1, hp, mana, enemyHp, outcome: 'won', log };
  const move = nextMove(state, data);
  if (move.damage > 0) {
    hp = Math.max(0, hp - move.damage);
    log.push(fill(t.enemyHits, { move: move.name, hp: move.damage }));
  } else log.push(fill(t.enemyWaits, { move: move.name }));
  mana = Math.min(data.player.mana, mana + data.player.manaPerTurn);
  return { turn: state.turn + 1, hp, mana, enemyHp, outcome: hp <= 0 ? 'lost' : null, log };
}
