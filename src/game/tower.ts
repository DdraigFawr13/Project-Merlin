// The tower (P6.S1, D-024): the Ember Archive rebuilt room by room with ember dust. Pure and
// immutable like the mage sheet: every function returns a new Tower and never reads the clock
// (GAME-01). Rooms, costs and quest dust are data in src/data/tower.json (GAME-04).
import towerData from '../data/tower.json';
import type { Band } from '../engine/casting/index.ts';
import type { Progress } from './progress.ts';

export interface Room {
  id: string;
  name: string;
  /** Ember dust to rebuild it; the first room costs 0 and is open from the start. */
  cost: number;
  holds: string;
  dark: string;
  lit: string;
}

/** A word taught in a room (P6.S2): traced enough times at a good enough band, then known. */
export interface Lesson {
  word: string;
  room: string;
  /** Good traces needed. */
  traces: number;
  /** The lowest band that counts. */
  atLeast: Band;
  /** XP for learning the word, paid once. */
  xp: number;
  /** Maren's lines; {left} is the traces still needed, {band} the band of a trace that did not count. */
  intro: string;
  good: string;
  again: string;
  done: string;
}

export interface TowerRules {
  rulesVersion: number;
  start: Pick<Tower, 'dust' | 'rooms'>;
  /** Ember dust for finishing a quest step the first time, by quest id. */
  questDust: Record<string, number>;
  /** In story order: a room can be rebuilt only after the one before it. */
  rooms: Room[];
  lessons: Lesson[];
}

export interface Tower {
  dust: number;
  /** Rebuilt rooms, by id. */
  rooms: string[];
  /** Words learned in lessons (P6.S2). */
  learned: string[];
  /** Chores done on the last day one was done (P6.S3); a new day starts empty. */
  chores: { day: string | null; done: string[] };
}

const BANDS: readonly Band[] = ['fizzle', 'weak', 'sound', 'strong'];

function fail(msg: string): never {
  throw new Error(`tower: ${msg}`);
}
const isCount = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isText = (v: unknown) => typeof v === 'string' && v !== '';

/** Check the rules at load. */
export function parseTower(raw: unknown): TowerRules {
  const r = raw as TowerRules;
  if (!r || typeof r !== 'object' || !Number.isInteger(r.rulesVersion)) fail('bad rules');
  if (!Array.isArray(r.rooms) || r.rooms.length === 0) fail('no rooms');
  const ids = new Set<string>();
  r.rooms.forEach((room, i) => {
    if (!isText(room.id) || ids.has(room.id)) fail(`room ${i} id`);
    ids.add(room.id);
    if (!isCount(room.cost)) fail(`room ${room.id} cost`);
    for (const k of ['name', 'holds', 'dark', 'lit'] as const)
      if (!isText(room[k])) fail(`room ${room.id} ${k}`);
    if (i > 0 && room.cost <= r.rooms[i - 1].cost) fail('each room must cost more than the one before');
  });
  if (r.rooms[0].cost !== 0) fail('the first room must be free');
  if (!isCount(r.start?.dust) || !Array.isArray(r.start.rooms)) fail('bad start');
  if (!r.start.rooms.includes(r.rooms[0].id)) fail('the start must hold the first room');
  for (const id of r.start.rooms) if (!ids.has(id)) fail(`start room ${id}`);
  for (const [id, dust] of Object.entries(r.questDust ?? {})) if (!isCount(dust)) fail(`quest ${id} dust`);
  if (!Array.isArray(r.lessons)) fail('no lessons list');
  for (const l of r.lessons) {
    if (!isText(l.word) || !ids.has(l.room)) fail(`lesson ${l.word} room`);
    if (!isCount(l.traces) || l.traces < 1 || !isCount(l.xp)) fail(`lesson ${l.word} numbers`);
    if (!BANDS.includes(l.atLeast)) fail(`lesson ${l.word} band`);
    for (const k of ['intro', 'good', 'again', 'done'] as const)
      if (!isText(l[k])) fail(`lesson ${l.word} ${k}`);
  }
  return r;
}

export const towerRules = parseTower(towerData);

export function newTower(rules = towerRules): Tower {
  return {
    dust: rules.start.dust,
    rooms: [...rules.start.rooms],
    learned: [],
    chores: { day: null, done: [] },
  };
}

/** Check a saved tower; null when it is sound. */
export function checkTower(t: Tower | undefined): string | null {
  if (!t || typeof t !== 'object') return 'no tower';
  if (!isCount(t.dust)) return 'bad ember dust';
  if (!Array.isArray(t.rooms) || !t.rooms.every(isText)) return 'bad rooms';
  if (t.learned !== undefined && (!Array.isArray(t.learned) || !t.learned.every(isText)))
    return 'bad learned words';
  return null;
}

/** A saved tower with every field: saves from P6.S1 have no learned words or chores yet. */
export function fillTower(t: Tower): Tower {
  return { ...t, learned: t.learned ?? [], chores: t.chores ?? { day: null, done: [] } };
}

// ---- Lessons (P6.S2) -------------------------------------------------------------------------

export function lessonFor(word: string, rules = towerRules): Lesson | null {
  return rules.lessons.find((l) => l.word === word) ?? null;
}

/** A word is known unless a lesson teaches it and the lesson is not done. */
export function isKnown(t: Tower, word: string, rules = towerRules): boolean {
  return lessonFor(word, rules) === null || t.learned.includes(word);
}

/** Does a traced band count toward a lesson? */
export function counts(lesson: Lesson, b: Band): boolean {
  return BANDS.indexOf(b) >= BANDS.indexOf(lesson.atLeast);
}

/** The word is learned. Returns the same tower when it already was. */
export function learn(t: Tower, word: string): Tower {
  return t.learned.includes(word) ? t : { ...t, learned: [...t.learned, word] };
}

export type RoomState = 'built' | 'next' | 'later';

/** Built, the next one to rebuild, or later (after the next one). */
export function roomState(t: Tower, id: string, rules = towerRules): RoomState {
  if (t.rooms.includes(id)) return 'built';
  const next = rules.rooms.find((r) => !t.rooms.includes(r.id));
  return next?.id === id ? 'next' : 'later';
}

export type Rebuilt = { ok: true; tower: Tower } | { ok: false; why: 'built' | 'order' | 'dust' | 'unknown' };

/** Spend ember dust to rebuild the next room in story order. */
export function rebuild(t: Tower, id: string, rules = towerRules): Rebuilt {
  const room = rules.rooms.find((r) => r.id === id);
  if (!room) return { ok: false, why: 'unknown' };
  const state = roomState(t, id, rules);
  if (state === 'built') return { ok: false, why: 'built' };
  if (state === 'later') return { ok: false, why: 'order' };
  if (t.dust < room.cost) return { ok: false, why: 'dust' };
  return { ok: true, tower: { ...t, dust: t.dust - room.cost, rooms: [...t.rooms, id] } };
}

/**
 * Ember dust for a quest step. Pays only when the step is not yet among the finished quests, so
 * call it before the quest is recorded. Unknown ids earn nothing.
 */
export function questDust(t: Tower, id: string, finished: readonly string[], rules = towerRules): Tower {
  const dust = rules.questDust[id];
  if (dust === undefined || finished.includes(id)) return t;
  return { ...t, dust: t.dust + dust };
}

/** The tower for a save made before the tower: dust for every quest step already finished. */
export function towerFor(finished: readonly string[], rules = towerRules): Tower {
  return finished.reduce((t, id, i) => questDust(t, id, finished.slice(0, i), rules), newTower(rules));
}

/** Finish a lesson: the word is learned and its XP paid, once. An unknown lesson changes nothing. */
export function finishLesson(
  t: Tower,
  p: Progress,
  word: string,
  rules = towerRules,
): { tower: Tower; progress: Progress } {
  const lesson = lessonFor(word, rules);
  if (!lesson || t.learned.includes(word)) return { tower: t, progress: p };
  return { tower: learn(t, word), progress: { ...p, xp: p.xp + lesson.xp } };
}
