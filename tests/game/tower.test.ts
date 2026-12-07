import { describe, expect, it } from 'vitest';
import towerData from '../../src/data/tower.json';
import {
  counts,
  finishLesson,
  isKnown,
  learn,
  lessonFor,
  newTower,
  parseTower,
  questDust,
  rebuild,
  roomState,
  towerFor,
  towerRules,
} from '../../src/game/tower.ts';
import { SAVE_VERSION, parseSave } from '../../src/game/save.ts';
import { newProgress } from '../../src/game/progress.ts';

describe('tower rules', () => {
  it('loads the shipped rooms in story order, the Library first and open', () => {
    expect(towerRules.rooms.map((r) => r.id)).toEqual([
      'library',
      'hearth-hall',
      'observatory',
      'alchemy',
      'forge',
    ]);
    expect(newTower()).toEqual({ dust: 0, rooms: ['library'], learned: [], chores: { day: null, done: [] } });
  });

  it('refuses rules that break the room order or leave the first room locked', () => {
    const rooms = structuredClone(towerData.rooms);
    rooms[2].cost = rooms[1].cost;
    expect(() => parseTower({ ...towerData, rooms })).toThrow(/cost more/);
    expect(() => parseTower({ ...towerData, start: { dust: 0, rooms: [] } })).toThrow(/first room/);
  });
});

describe('rebuilding rooms', () => {
  it('rebuilds only the next room, and only with enough dust', () => {
    const t = { ...newTower(), dust: 40 };
    expect(roomState(t, 'library')).toBe('built');
    expect(roomState(t, 'hearth-hall')).toBe('next');
    expect(roomState(t, 'observatory')).toBe('later');
    expect(rebuild(t, 'observatory')).toEqual({ ok: false, why: 'order' });
    expect(rebuild(t, 'library')).toEqual({ ok: false, why: 'built' });
    expect(rebuild({ ...t, dust: 29 }, 'hearth-hall')).toEqual({ ok: false, why: 'dust' });
    expect(rebuild(t, 'hearth-hall')).toEqual({
      ok: true,
      tower: { ...t, dust: 10, rooms: ['library', 'hearth-hall'] },
    });
  });
});

describe('quest dust', () => {
  it('pays a quest step once, and nothing for unknown steps', () => {
    const t = newTower();
    expect(questDust(t, 'prologue:ash-wraith', []).dust).toBe(20);
    expect(questDust(t, 'prologue:ash-wraith', ['prologue:ash-wraith'])).toBe(t);
    expect(questDust(t, 'nowhere', [])).toBe(t);
  });

  it('gives an older save the dust for steps it already finished, once each', () => {
    expect(towerFor(['prologue:cold-hearth', 'prologue:cold-hearth', 'prologue:ash-wraith']).dust).toBe(25);
  });
});

describe('save version 2', () => {
  it('upgrades a version 1 save to hold the tower, with dust for the Prologue so far', () => {
    const progress = { ...newProgress(), quests: ['prologue:cold-hearth', 'prologue:water-and-ash'] };
    const loaded = parseSave(JSON.stringify({ version: 1, progress, dusk: null }));
    expect(SAVE_VERSION).toBe(2);
    expect(loaded).toMatchObject({
      ok: true,
      upgradedFrom: 1,
      save: { tower: { dust: 10, rooms: ['library'] } },
    });
  });

  it('refuses a version 2 save with a damaged tower', () => {
    const save = { version: 2, progress: newProgress(), dusk: null, tower: { dust: -1, rooms: [] } };
    expect(parseSave(JSON.stringify(save))).toMatchObject({ ok: false, problem: /ember dust/ });
  });
});

describe('lessons', () => {
  it('hides Ventus until its lesson is done, and leaves other words known', () => {
    const t = newTower();
    expect(isKnown(t, 'ventus')).toBe(false);
    expect(isKnown(t, 'ignis')).toBe(true);
    const learnt = learn(t, 'ventus');
    expect(isKnown(learnt, 'ventus')).toBe(true);
    expect(learn(learnt, 'ventus')).toBe(learnt);
  });

  it('teaches Ventus, Terra and Umbra in the Library, and hides all three at first', () => {
    expect(towerRules.lessons.map((l) => [l.word, l.room])).toEqual([
      ['ventus', 'library'],
      ['terra', 'library'],
      ['umbra', 'library'],
    ]);
    expect(['ventus', 'terra', 'umbra'].map((w) => isKnown(newTower(), w))).toEqual([false, false, false]);
  });

  it('counts Sound and Strong traces toward the Ventus lesson, not Weak', () => {
    const l = lessonFor('ventus')!;
    expect([counts(l, 'strong'), counts(l, 'sound'), counts(l, 'weak'), counts(l, 'fizzle')]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("pays a lesson's XP once, when the word is learned", () => {
    const first = finishLesson(newTower(), newProgress(), 'ventus');
    expect(first.tower.learned).toEqual(['ventus']);
    expect(first.progress.xp).toBe(lessonFor('ventus')!.xp);
    expect(finishLesson(first.tower, first.progress, 'ventus').progress.xp).toBe(first.progress.xp);
  });

  it('reads a P6.S1 save, which has no learned words, as knowing none', () => {
    const save = { version: 2, progress: newProgress(), dusk: null, tower: { dust: 3, rooms: ['library'] } };
    expect(parseSave(JSON.stringify(save))).toMatchObject({ ok: true, save: { tower: { learned: [] } } });
  });
});
