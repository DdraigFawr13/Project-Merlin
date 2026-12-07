import { describe, expect, it } from 'vitest';
import towerData from '../../src/data/tower.json';
import { defaultLexicon } from '../../src/engine/casting/index.ts';
import type { CastResult } from '../../src/engine/casting/index.ts';
import {
  askFor,
  choreRules,
  choresFor,
  creatureOf,
  doChore,
  doneOn,
  judgeChore,
  parseChores,
  fightFor,
  winCreature,
} from '../../src/game/chores.ts';
import { potency } from '../../src/engine/casting/rules.ts';
import { fightTurn, prologue, startFight } from '../../src/game/prologue.ts';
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

describe('creature chores (P6.S4)', () => {
  const days = Array.from({ length: 60 }, (_, i) => `2027-01-${String((i % 31) + 1).padStart(2, '0')}-${i}`);
  const mite = choreRules.creatures.find((c) => c.id === 'ash-mite')!;
  const miteChore = { id: 'creature:ash-mite', title: mite.title, text: mite.text, creature: 'ash-mite' };

  it('takes the last chore on some days, never more than one, and leaves the other picks alone', () => {
    const t = newTower();
    const lists = days.map((d) => choresFor(d, t));
    const withCreature = lists.filter((l) => l.some((c) => c.creature));
    expect(withCreature.length).toBeGreaterThan(0);
    expect(withCreature.length).toBeLessThan(days.length);
    for (const l of withCreature) {
      expect(l.filter((c) => c.creature)).toHaveLength(1);
      expect(l[l.length - 1].creature).toBe('ash-mite');
    }
    const noCreatures = { ...choreRules, creatures: [] };
    days.forEach((d, i) => expect(lists[i].slice(0, -1)).toEqual(choresFor(d, t, noCreatures).slice(0, -1)));
  });

  it('refuses a creature with a bad affinity word', () => {
    const creatures = [{ ...mite, enemy: { ...mite.enemy, affinity: { nebula: 2 } } }];
    expect(() =>
      parseChores({ ...towerData.chores, creatures }, new Set(defaultLexicon.words.keys())),
    ).toThrow(/nebula/);
  });

  it("fights with the Prologue player and the mite's own numbers and lines", () => {
    const data = fightFor(mite);
    expect(data.player).toEqual(prologue.player);
    const hit = { ...cast('sound', 'aqua'), potency: 18 };
    const s = fightTurn(startFight(data), { kind: 'cast', result: hit }, data);
    expect(s.enemyHp).toBe(mite.enemy.hp - 18);
    expect(s.hp).toBe(prologue.player.hp - 2);
    expect(s.log[0]).toBe('aqua sphaera strikes the mite for 18.');
  });

  it('falls to two Sound Aqua spheres, and takes more turns with Lux or Ignis (numbers proposed)', () => {
    const hit = (element: string, grade: number) =>
      Math.round(
        potency({ base: 10, power: 1, grade, perks: 0, affinity: mite.enemy.affinity[element] ?? 1 }),
      );
    const turns = (dmg: number) => Math.ceil(mite.enemy.hp / dmg);
    expect(turns(hit('aqua', 80))).toBe(2);
    expect(turns(hit('aqua', 65))).toBe(3);
    expect(turns(hit('lux', 80))).toBeGreaterThan(3);
    expect(turns(hit('ignis', 80))).toBeGreaterThan(turns(hit('lux', 80)));
  });

  it('pays the finishing band plus the bonus, once a day', () => {
    expect(creatureOf(miteChore)).toBe(mite);
    const won = winCreature(newTower(), '2026-12-07', miteChore, 'sound');
    expect(won).toMatchObject({ verdict: 'done', dust: choreRules.dustByBand.sound + mite.bonusDust });
    expect(doneOn(won.tower, '2026-12-07')).toEqual(['creature:ash-mite']);
    expect(winCreature(won.tower, '2026-12-07', miteChore, 'strong')).toMatchObject({
      verdict: 'already',
      dust: 0,
    });
    expect(askFor(miteChore)).toBe('a fight: Ash mite');
  });
});
