// The tower (P6.S1, D-024): the Ember Archive rebuilt room by room with ember dust. Pure and
// immutable like the mage sheet: every function returns a new Tower and never reads the clock
// (GAME-01). Rooms, costs and quest dust are data in src/data/tower.json (GAME-04).
import towerData from '../data/tower.json';

export interface Room {
  id: string;
  name: string;
  /** Ember dust to rebuild it; the first room costs 0 and is open from the start. */
  cost: number;
  holds: string;
  dark: string;
  lit: string;
}

export interface TowerRules {
  rulesVersion: number;
  start: Tower;
  /** Ember dust for finishing a quest step the first time, by quest id. */
  questDust: Record<string, number>;
  /** In story order: a room can be rebuilt only after the one before it. */
  rooms: Room[];
}

export interface Tower {
  dust: number;
  /** Rebuilt rooms, by id. */
  rooms: string[];
}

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
  return r;
}

export const towerRules = parseTower(towerData);

export function newTower(rules = towerRules): Tower {
  return { dust: rules.start.dust, rooms: [...rules.start.rooms] };
}

/** Check a saved tower; null when it is sound. */
export function checkTower(t: Tower | undefined): string | null {
  if (!t || typeof t !== 'object') return 'no tower';
  if (!isCount(t.dust)) return 'bad ember dust';
  if (!Array.isArray(t.rooms) || !t.rooms.every(isText)) return 'bad rooms';
  return null;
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
  return { ok: true, tower: { dust: t.dust - room.cost, rooms: [...t.rooms, id] } };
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
