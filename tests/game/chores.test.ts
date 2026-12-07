import { describe, expect, it } from 'vitest';
import towerData from '../../src/data/tower.json';
import { defaultLexicon } from '../../src/engine/casting/index.ts';
import type { CastResult } from '../../src/engine/casting/index.ts';
import {
  askFor,
  choreRules,
  choresFor,
  doChore,
  doneOn,
  judgeChore,
  parseChores,
} from '../../src/game/chores.ts';
import { learn, newTower } from '../../src/game/tower.ts';
import { hashSeed, pick, seeded } from '../../src/game/seed.ts';

/** A cast result with only the fields chores read. */
const cast = (band: CastResult['band'], element = 'lux', form = 'sphaera'): CastResult => ({
  rulesVersion: 2,
  spell: band === 'fizzle' ? null : { element, form, name: `${element} ${form}` },
  grade: { fizzle: 40, weak: 65, sound: 80, strong: 95 }[band],
  band,
  fizzled: band === 'fizzle',
  fizzleReason: band === 'fizzle' ? 'grade' : null,
  critical: band === 'strong',
  faults: [],
  primaryFault: null,
  potency: 0,
  mana: 5,
});
const chore = (id: string) => choreRules.list.find((c) => c.id === id)!;

describe('chore rules', () => {
  it('loads the shipped chores, and refuses a chore naming a word outside the lexicon', () => {
    expect(choreRules.list.length).toBeGreaterThanOrEqual(choreRules.perDay);
    const list = [...towerData.chores.list, { id: 'mist', title: 'Mist', text: 'Mist.', element: 'nebula' }];
    expect(() => parseChores({ ...towerData.chores, list }, new Set(defaultLexicon.words.keys()))).toThrow(
      /word nebula/,
    );
  });
});

describe("today's chores", () => {
  // GAME-06: one determinism test. The same day always rolls the same chores.
  it('rolls the same three chores for the same day', () => {
    const t = newTower();
    const a = choresFor('2026-12-07', t).map((c) => c.id);
    expect(a).toHaveLength(3);
    expect(new Set(a).size).toBe(3);
    expect(choresFor('2026-12-07', t).map((c) => c.id)).toEqual(a);
  });

  it('offers Ventus chores only once Ventus is learned', () => {
    const days = Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    const before = days.flatMap((d) => choresFor(d, newTower()).map((c) => c.id));
    expect(before.some((id) => id === 'shelves' || id === 'smoke')).toBe(false);
    const after = days.flatMap((d) => choresFor(d, learn(newTower(), 'ventus')).map((c) => c.id));
    expect(after.some((id) => id === 'shelves' || id === 'smoke')).toBe(true);
  });

  it('picks distinct items from a seeded generator', () => {
    const next = seeded(hashSeed('x'));
    const out = pick([1, 2, 3, 4, 5], 5, next);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('doing a chore', () => {
  it('needs the element and vessel the chore names, and a spell that holds', () => {
    expect(judgeChore(chore('frost'), cast('sound', 'ignis', 'unda'))).toBe('done');
    expect(judgeChore(chore('frost'), cast('sound', 'ignis', 'sphaera'))).toBe('wrong');
    expect(judgeChore(chore('braziers'), cast('weak', 'lux', 'murus'))).toBe('done');
    expect(judgeChore(chore('braziers'), cast('fizzle'))).toBe('fizzled');
    expect(judgeChore(chore('door'), cast('sound', 'aqua', 'murus'))).toBe('done');
  });

  it('says what a chore asks for', () => {
    expect([askFor(chore('frost')), askFor(chore('braziers')), askFor(chore('door'))]).toEqual([
      'Ignis in Unda',
      'Lux, any vessel',
      'any heart in Murus',
    ]);
  });

  it('pays dust by band once a day, and a new day starts fresh', () => {
    const t = newTower();
    const first = doChore(t, '2026-12-07', chore('braziers'), cast('strong'));
    expect(first).toMatchObject({ verdict: 'done', dust: choreRules.dustByBand.strong });
    expect(first.tower.dust).toBe(choreRules.dustByBand.strong);
    expect(doneOn(first.tower, '2026-12-07')).toEqual(['braziers']);
    const again = doChore(first.tower, '2026-12-07', chore('braziers'), cast('strong'));
    expect(again).toMatchObject({ verdict: 'already', dust: 0, tower: first.tower });
    expect(doneOn(first.tower, '2026-12-08')).toEqual([]);
    const wrong = doChore(t, '2026-12-07', chore('frost'), cast('strong'));
    expect(wrong).toMatchObject({ verdict: 'wrong', dust: 0, tower: t });
  });
});
