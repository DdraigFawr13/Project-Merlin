// The first save (P1.S6, GAME-05): the mage sheet and the dusk setting, kept on the phone only.
// Every save carries a version; an older one is upgraded on load. A save that cannot be read
// (damaged, or from a newer version) is never overwritten silently: writes stay off until the
// player chooses to start fresh, and the old text is first set aside under a second key.
import type { DuskSetting } from './dusk.ts';
import { newProgress } from './progress.ts';
import type { Progress } from './progress.ts';
import { checkTower, fillTower, newTower, towerFor } from './tower.ts';
import type { Tower } from './tower.ts';

/** 2: the tower (P6.S1, D-024). */
export const SAVE_VERSION = 2;
import { SAVE_KEY } from './save-key.ts';
export { SAVE_KEY };
export const SET_ASIDE_KEY = 'ember-archive/save-unreadable';

export interface SaveData {
  version: number;
  progress: Progress;
  dusk: DuskSetting | null;
  tower: Tower;
}

/** Upgrades by the version they upgrade from: upgrades[1] turns a version 1 save into version 2. */
export const upgrades: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {
  // Version 2 adds the tower, with ember dust for quest steps already finished.
  1: (old) => {
    const quests = (old.progress as Progress | undefined)?.quests;
    const finished = Array.isArray(quests) ? quests.filter((q) => typeof q === 'string') : [];
    return { ...old, version: 2, tower: towerFor(finished) };
  },
};

/** The part of localStorage a save uses, so tests can pass a plain map. */
export interface SaveStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type Loaded =
  { ok: true; save: SaveData; upgradedFrom: number | null } | { ok: false; problem: string };

export function freshSave(): SaveData {
  return { version: SAVE_VERSION, progress: newProgress(), dusk: null, tower: newTower() };
}

const isCount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isGrade = (v: unknown) => isCount(v) && (v as number) <= 100;

function checkProgress(p: Progress): string | null {
  if (!p || typeof p !== 'object') return 'no progress';
  if (!isCount(p.xp) || !isCount(p.runes)) return 'bad xp or rune count';
  if (!Array.isArray(p.recent) || !p.recent.every(isGrade)) return 'bad rune grades';
  if (!p.strong || typeof p.strong !== 'object' || !Object.values(p.strong).every(isCount))
    return 'bad mastery counts';
  if (!Array.isArray(p.quests) || !p.quests.every((q) => typeof q === 'string')) return 'bad quests';
  const d = p.dusk;
  if (!d || !isCount(d.kept) || !(d.lastDay === null || /^\d{4}-\d\d-\d\d$/.test(d.lastDay)))
    return 'bad dusk record';
  return null;
}

function checkDusk(d: DuskSetting | null): string | null {
  if (d === null) return null;
  if (d.kind === 'time') return isCount(d.minutes) && d.minutes < 1440 ? null : 'bad dusk time';
  if (d.kind === 'place')
    return Math.abs(d.lat) <= 90 && Math.abs(d.lon) <= 180 && Number.isFinite(d.lat + d.lon)
      ? null
      : 'bad dusk place';
  return 'bad dusk setting';
}

/** Read a save's text. No text is a fresh start, not a problem. */
export function parseSave(text: string | null): Loaded {
  if (text === null) return { ok: true, save: freshSave(), upgradedFrom: null };
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, problem: 'the save is damaged (not JSON)' };
  }
  if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.version))
    return { ok: false, problem: 'the save has no version' };
  const from = raw.version as number;
  if (from > SAVE_VERSION) return { ok: false, problem: `the save is from a newer version (${from})` };
  while ((raw.version as number) < SAVE_VERSION) {
    const up = upgrades[raw.version as number];
    if (!up) return { ok: false, problem: `no upgrade from save version ${raw.version}` };
    raw = up(raw);
  }
  const save = raw as unknown as SaveData;
  const problem = checkProgress(save.progress) ?? checkDusk(save.dusk ?? null) ?? checkTower(save.tower);
  if (problem) return { ok: false, problem: `the save is damaged (${problem})` };
  return {
    ok: true,
    save: {
      version: SAVE_VERSION,
      progress: save.progress,
      dusk: save.dusk ?? null,
      tower: fillTower(save.tower),
    },
    upgradedFrom: from === SAVE_VERSION ? null : from,
  };
}

export function loadSave(store: SaveStore): Loaded {
  return parseSave(store.getItem(SAVE_KEY));
}

export function writeSave(store: SaveStore, save: SaveData): void {
  store.setItem(SAVE_KEY, JSON.stringify({ ...save, version: SAVE_VERSION }));
}

/** Start fresh after an unreadable save: keep its text under SET_ASIDE_KEY first. */
export function setAsideAndStartFresh(store: SaveStore): SaveData {
  const old = store.getItem(SAVE_KEY);
  if (old !== null) store.setItem(SET_ASIDE_KEY, old);
  const save = freshSave();
  writeSave(store, save);
  return save;
}
