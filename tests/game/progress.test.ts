import { describe, expect, it } from 'vitest';
import { defaultLexicon } from '../../src/engine/casting/index.ts';
import type { CastResult } from '../../src/engine/casting/index.ts';
import {
  levelOf,
  masteryBonus,
  masteryTable,
  newProgress,
  parseRules,
  precision,
  progressRules as rules,
  rankOf,
  recordPractice,
  recordQuest,
  recordSpell,
} from '../../src/game/progress.ts';

/** A cast result with only the fields the sheet reads. */
const spellResult = (
  grade: number,
  band: CastResult['band'],
  element = 'lux',
  form = 'sphaera',
): CastResult => ({
  rulesVersion: 2,
  spell: band === 'fizzle' ? null : { element, form, name: `${element} ${form}` },
  grade,
  band,
  fizzled: band === 'fizzle',
  fizzleReason: band === 'fizzle' ? 'grade' : null,
  critical: band === 'strong',
  faults: [],
  primaryFault: null,
  potency: 0,
  mana: 5,
});

describe('progress rules data', () => {
  it('loads, and refuses ranks that do not climb', () => {
    expect(rules.mastery.map((r) => r.name)).toEqual(['Novice', 'Adept', 'Expert', 'Mastered']);
    const bad = structuredClone(rules);
    bad.mastery[2].strong = bad.mastery[1].strong;
    expect(() => parseRules(bad)).toThrow(/more Strong casts/);
  });
});

describe('Precision', () => {
  it('is empty before the first rune, then the rounded average of the latest window', () => {
    let p = newProgress();
    expect(precision(p)).toBeNull();
    p = recordPractice(p, 70, 'weak');
    p = recordPractice(p, 81, 'sound');
    expect(precision(p)).toBe(76); // 75.5 rounds up
    for (let i = 0; i < rules.precisionWindow; i++) p = recordPractice(p, 90, 'strong');
    expect(p.recent).toHaveLength(rules.precisionWindow);
    expect(precision(p)).toBe(90); // the two early runes have rolled out
    expect(p.runes).toBe(rules.precisionWindow + 2);
  });

  it('averages the runes of a spell by their own tracing grade', () => {
    const p = recordSpell(newProgress(), spellResult(70, 'weak'), [80, 60]);
    expect(precision(p)).toBe(70);
  });

  it('refuses a grade outside 0 to 100', () => {
    expect(() => recordPractice(newProgress(), 101, 'strong')).toThrow(/rune grade/);
  });
});

describe('XP and level', () => {
  it('climbs by levelStep x level', () => {
    const step = rules.xp.levelStep;
    expect(levelOf(0)).toEqual({ level: 1, into: 0, needs: step });
    expect(levelOf(step - 1).level).toBe(1);
    expect(levelOf(step)).toEqual({ level: 2, into: 0, needs: 2 * step });
    expect(levelOf(step + 2 * step)).toEqual({ level: 3, into: 0, needs: 3 * step });
  });

  it('pays casts by band and each quest step once', () => {
    let p = recordSpell(newProgress(), spellResult(95, 'strong'), [95, 95]);
    expect(p.xp).toBe(rules.xp.byBand.strong);
    p = recordQuest(p, 'prologue:ash-wraith');
    p = recordQuest(p, 'prologue:ash-wraith');
    p = recordQuest(p, 'not-a-quest');
    expect(p.xp).toBe(rules.xp.byBand.strong + rules.xp.quests['prologue:ash-wraith']);
  });
});

describe('mastery', () => {
  it('counts only Strong casts, per element and form, and gives that spell its bonus', () => {
    let p = newProgress();
    p = recordSpell(p, spellResult(85, 'sound'), [85, 85]);
    expect(rankOf(p, 'lux-sphaera').count).toBe(0);
    const adept = rules.mastery[1];
    for (let i = 0; i < adept.strong; i++) p = recordSpell(p, spellResult(92, 'strong'), [92, 92]);
    const r = rankOf(p, 'lux-sphaera');
    expect(r.name).toBe(adept.name);
    expect(r.next?.name).toBe(rules.mastery[2].name);
    expect(masteryBonus(p, { element: 'lux', form: 'sphaera' })).toBe(adept.bonus);
    expect(masteryBonus(p, { element: 'ignis', form: 'sphaera' })).toBe(0);
  });

  it('lists every element with every form in the lexicon', () => {
    const names = masteryTable(newProgress(), defaultLexicon).map((s) => s.name);
    expect(names).toEqual([
      'Ignis Sphaera',
      'Ignis Unda',
      'Ignis Murus',
      'Aqua Sphaera',
      'Aqua Unda',
      'Aqua Murus',
      'Lux Sphaera',
      'Lux Unda',
      'Lux Murus',
      'Ventus Sphaera',
      'Ventus Unda',
      'Ventus Murus',
      'Terra Sphaera',
      'Terra Unda',
      'Terra Murus',
      'Umbra Sphaera',
      'Umbra Unda',
      'Umbra Murus',
    ]);
  });
});
