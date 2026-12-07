// The mage sheet's live state for the screens (P1.S6). Rules live in src/game (progress, dusk,
// save); this file only holds the current save, reads the clock for the rules (GAME-01: time is
// injected, here at the edge) and writes every change to the phone's storage.
import type { Band, CastResult } from '../engine/casting/index.ts';
import { coarsePlace, judgeDusk, keepDusk, localDay } from '../game/dusk.ts';
import { doChore, winCreature } from '../game/chores.ts';
import type { Chore, ChoreVerdict } from '../game/chores.ts';
import type { DuskSetting, DuskVerdict, Now } from '../game/dusk.ts';
import { recordPractice, recordQuest, recordSpell } from '../game/progress.ts';
import type { Progress } from '../game/progress.ts';
import { finishLesson, questDust, rebuild } from '../game/tower.ts';
import type { Rebuilt, Tower } from '../game/tower.ts';
import { freshSave, loadSave, setAsideAndStartFresh, writeSave } from '../game/save.ts';
import type { SaveData, SaveStore } from '../game/save.ts';

/** Storage that is never there (private browsing, blocked storage): nothing is kept. */
const nowhere: SaveStore = { getItem: () => null, setItem: () => {} };
function phoneStore(): SaveStore {
  try {
    return typeof localStorage === 'undefined' ? nowhere : localStorage;
  } catch {
    return nowhere;
  }
}

export function now(): Now {
  const d = new Date();
  return { ms: d.getTime(), offsetMin: d.getTimezoneOffset() };
}

class Sheet {
  #store = phoneStore();
  save: SaveData = $state.raw(freshSave());
  /** Set when the save on the phone could not be read; nothing is written until it is cleared. */
  problem: string | null = $state(null);

  constructor() {
    const loaded = loadSave(this.#store);
    if (loaded.ok) this.save = loaded.save;
    else this.problem = loaded.problem;
  }

  #set(progress: Progress, dusk: DuskSetting | null = this.save.dusk, tower: Tower = this.save.tower) {
    this.save = { ...this.save, progress, dusk, tower };
    if (this.problem) return;
    try {
      writeSave(this.#store, this.save);
    } catch {
      // Storage full or blocked: play goes on; the sheet still shows this session's progress.
    }
  }

  get progress(): Progress {
    return this.save.progress;
  }

  practised(grade: number, band: Band) {
    this.#set(recordPractice(this.progress, grade, band));
  }
  cast(result: CastResult, runeGrades: readonly number[]) {
    this.#set(recordSpell(this.progress, result, runeGrades));
  }
  get tower(): Tower {
    return this.save.tower;
  }

  quest(id: string) {
    // Dust first: it pays only while the step is not yet among the finished quests.
    const tower = questDust(this.tower, id, this.progress.quests);
    this.#set(recordQuest(this.progress, id), this.save.dusk, tower);
  }
  /** The player's local day, for today's chores. */
  today(): string {
    return localDay(now());
  }
  /** A spell cast for a chore: the cast is recorded, and the chore is done if the spell fits. */
  chore(
    chore: Chore,
    result: CastResult,
    runeGrades: readonly number[],
  ): { verdict: ChoreVerdict; dust: number } {
    const r = doChore(this.tower, this.today(), chore, result);
    this.#set(recordSpell(this.progress, result, runeGrades), this.save.dusk, r.tower);
    return { verdict: r.verdict, dust: r.dust };
  }
  /** A creature chore won: paid by the finishing cast's band plus its bonus, once a day. */
  creatureWon(chore: Chore, finishing: Band): { verdict: 'done' | 'already'; dust: number } {
    const r = winCreature(this.tower, this.today(), chore, finishing);
    if (r.verdict === 'done') this.#set(this.progress, this.save.dusk, r.tower);
    return { verdict: r.verdict, dust: r.dust };
  }
  /** A lesson's word is learned and its XP paid, once. */
  learn(word: string) {
    const r = finishLesson(this.tower, this.progress, word);
    this.#set(r.progress, this.save.dusk, r.tower);
  }
  /** Spend ember dust on the next room; a refusal changes nothing. */
  rebuild(id: string): Rebuilt {
    const r = rebuild(this.tower, id);
    if (r.ok) this.#set(this.progress, this.save.dusk, r.tower);
    return r;
  }
  /** A spell cast on the dusk screen: records the cast, then keeps the ritual if it counts. */
  duskCast(result: CastResult, runeGrades: readonly number[]): DuskVerdict {
    const t = now();
    const verdict = judgeDusk(this.progress, result, this.save.dusk, t);
    let p = recordSpell(this.progress, result, runeGrades);
    if (verdict === 'kept') p = keepDusk(p, t);
    this.#set(p);
    return verdict;
  }
  setDuskPlace(lat: number, lon: number) {
    this.#set(this.progress, coarsePlace(lat, lon));
  }
  setDuskTime(minutes: number) {
    this.#set(this.progress, { kind: 'time', minutes });
  }
  /** After an unreadable save: set its text aside, then start a fresh one. */
  startFresh() {
    this.save = setAsideAndStartFresh(this.#store);
    this.problem = null;
  }
}

export const sheet = new Sheet();
