import { describe, expect, it } from 'vitest';
import { defaultLexicon as lex, resolveCast } from '../../src/engine/casting/index.ts';
import type { WordCast } from '../../src/engine/casting/index.ts';

const at = (grade: number, ...ids: string[]): WordCast[] => ids.map((word) => ({ word, grade }));

describe('resolveCast', () => {
  it('casts Ignis Sphaera at a Strong grade as a critical spell', () => {
    const r = resolveCast({ words: at(92, 'ignis', 'sphaera') }, lex);
    expect(r.spell).toEqual({ element: 'ignis', form: 'sphaera', name: 'Ignis Sphaera' });
    expect(r).toMatchObject({ grade: 92, band: 'strong', fizzled: false, critical: true });
    expect(r.potency).toBe(10 * 1.25); // B_sphaera 10, no power, neutral target
    expect(r.mana).toBe(2 + 3);
  });

  it('charges the same mana for a sloppy and a clean Magna, and the sloppy one is weaker', () => {
    const sloppy = resolveCast({ words: at(60, 'ignis', 'sphaera', 'magna') }, lex);
    const clean = resolveCast({ words: at(95, 'ignis', 'sphaera', 'magna') }, lex);
    expect(sloppy.mana).toBe((2 + 3) * 3);
    expect(clean.mana).toBe(sloppy.mana);
    expect(sloppy.potency).toBeCloseTo(10 * 2 * 0.6, 10);
    expect(clean.potency).toBe(10 * 2 * 1.25);
  });

  it('fizzles below a grade of 60 but still costs mana', () => {
    const r = resolveCast({ words: at(55, 'aqua', 'unda') }, lex);
    expect(r).toMatchObject({ band: 'fizzle', fizzled: true, fizzleReason: 'grade', potency: 0, mana: 6 });
    expect(r.spell?.name).toBe('Aqua Unda');
  });

  it('counts the weakest word for half the grade, rounded (D-020)', () => {
    expect(lex.spellGrade).toEqual({ weakestWeight: 0.5, strongNeedsEach: 90 });
    expect(resolveCast({ words: [...at(70, 'lux'), ...at(81, 'sphaera')] }, lex).grade).toBe(73); // (75.5 + 70) / 2
    // The idea note's example: 92, 88, 61 was a Sound 80 as a mean; now 71, Weak.
    const r = resolveCast({ words: [...at(92, 'ignis'), ...at(88, 'sphaera'), ...at(61, 'magna')] }, lex);
    expect(r).toMatchObject({ grade: 71, band: 'weak' });
  });

  it('is Strong only when every word grades 90 or more (D-020)', () => {
    expect(resolveCast({ words: [...at(90, 'lux'), ...at(95, 'sphaera')] }, lex)).toMatchObject({
      grade: 91,
      band: 'strong',
      critical: true,
    });
    // 89 and 100 would make 92; one word under 90 stops it just under Strong.
    expect(resolveCast({ words: [...at(89, 'lux'), ...at(100, 'sphaera')] }, lex)).toMatchObject({
      grade: 89,
      band: 'sound',
      critical: false,
    });
  });

  it('keeps a plain mean when the lexicon sets no spell grade rule (D-010)', () => {
    const plain = { ...lex, spellGrade: { weakestWeight: 0, strongNeedsEach: 0 } };
    expect(resolveCast({ words: [...at(89, 'lux'), ...at(90, 'sphaera')] }, plain).grade).toBe(90);
    expect(resolveCast({ words: [...at(70, 'lux'), ...at(81, 'sphaera')] }, plain).grade).toBe(76);
  });

  it('applies the target affinity of the spell element', () => {
    const affinity = { aqua: 2, ignis: 0 };
    const weak = resolveCast({ words: at(80, 'aqua', 'sphaera') }, lex, { affinity });
    const neutral = resolveCast({ words: at(80, 'aqua', 'sphaera') }, lex);
    const immune = resolveCast({ words: at(80, 'ignis', 'sphaera') }, lex, { affinity });
    expect(weak.potency).toBeCloseTo(neutral.potency * 2, 10);
    expect(immune).toMatchObject({ potency: 0, fizzled: false, band: 'sound' });
  });

  it('adds perk bonuses as (1 + sum)', () => {
    const base = resolveCast({ words: at(90, 'lux', 'unda') }, lex);
    const perked = resolveCast({ words: at(90, 'lux', 'unda') }, lex, { perks: [0.1, 0.15] });
    expect(perked.potency).toBeCloseTo(base.potency * 1.25, 10);
  });

  it.each([
    ['no form', ['ignis']],
    ['no element', ['sphaera', 'magna']],
    ['two elements', ['ignis', 'aqua', 'sphaera']],
    ['two vessels', ['ignis', 'sphaera', 'unda']],
    ['no words', []],
  ])('fizzles on bad grammar: %s', (_, ids) => {
    const r = resolveCast({ words: at(95, ...ids) }, lex);
    expect(r).toMatchObject({ spell: null, fizzled: true, fizzleReason: 'grammar', potency: 0 });
    expect(r.critical).toBe(false);
  });

  it.each([
    ['vessel before heart', ['sphaera', 'ignis'], 0, 'sphaera'],
    ['mark before vessel', ['ignis', 'magna', 'sphaera'], 1, 'magna'],
  ])('grades parts out of turn as a spell-order fault, and still casts: %s (D-020)', (_, ids, at0, word) => {
    const r = resolveCast({ words: at(95, ...ids) }, lex);
    expect(lex.orderCost).toBe(20);
    expect(r).toMatchObject({ fizzled: false, grade: 75, band: 'sound' });
    expect(r.spell?.name).toBe(ids.includes('magna') ? 'Ignis Sphaera Magna' : 'Ignis Sphaera');
    expect(r.primaryFault).toEqual({ code: 'spell-order', cost: 20, wordIndex: at0, word });
  });

  it('takes a spell fault from the method’s grader off the spell’s grade (D-020)', () => {
    const r = resolveCast(
      { words: at(95, 'ignis', 'sphaera'), faults: [{ code: 'heart-off-centre', cost: 7, wordIndex: 0 }] },
      lex,
    );
    expect(r.grade).toBe(88);
    expect(r.primaryFault).toEqual({ code: 'heart-off-centre', cost: 7, wordIndex: 0, word: 'ignis' });
    expect(() =>
      resolveCast({ words: at(95, 'ignis', 'sphaera'), faults: [{ code: 'x', cost: 1, wordIndex: 2 }] }, lex),
    ).toThrow(/names no word/);
  });

  it('fizzles on a word the caster does not know, at half mana', () => {
    const known = new Set(['ignis', 'sphaera']);
    const r = resolveCast({ words: at(95, 'ignis', 'sphaera', 'magna') }, lex, { known });
    expect(r).toMatchObject({ fizzled: true, fizzleReason: 'unknown-word', potency: 0, mana: 7.5 });
  });

  it('casts a partly known word at a reduced grade, with its own fault', () => {
    const known = new Set(['aqua', 'sphaera']);
    const partlyKnown = new Set(['magna']);
    const full = resolveCast({ words: at(90, 'aqua', 'sphaera', 'magna') }, lex);
    const part = resolveCast({ words: at(90, 'aqua', 'sphaera', 'magna') }, lex, { known, partlyKnown });
    expect(lex.partlyKnownCost).toBe(15);
    // (90 + 90 + 75) / 3 = 85 and the weakest 75 make 80.
    expect(part).toMatchObject({ fizzled: false, grade: 80, band: 'sound', mana: full.mana });
    expect(part.primaryFault).toEqual({ code: 'partly-known', cost: 15, wordIndex: 2, word: 'magna' });
    expect(part.potency).toBeLessThan(full.potency);
  });

  it('floors a partly known word at grade 0 and still names the largest fault', () => {
    const r = resolveCast(
      {
        words: [
          { word: 'lux', grade: 80 },
          { word: 'unda', grade: 10, faults: [{ code: 'shape', cost: 30 }] },
        ],
      },
      lex,
      { partlyKnown: new Set(['unda']) },
    );
    expect(r.grade).toBe(20); // mean (80 + max(0, 10 - 15)) / 2 = 40, weakest 0
    expect(r.faults.map((f) => f.code)).toEqual(['shape', 'partly-known']);
  });

  it('lists every fault largest first and names the largest as the primary fault', () => {
    const r = resolveCast(
      {
        words: [
          { word: 'ignis', grade: 70, faults: [{ code: 'shape', cost: 6, segment: 1 }] },
          {
            word: 'sphaera',
            grade: 80,
            faults: [
              { code: 'duration', cost: 3 },
              { code: 'stroke-order', cost: 12, segment: 0 },
            ],
          },
        ],
      },
      lex,
    );
    expect(r.faults.map((f) => f.code)).toEqual(['stroke-order', 'shape', 'duration']);
    expect(r.primaryFault).toEqual({
      code: 'stroke-order',
      cost: 12,
      segment: 0,
      wordIndex: 1,
      word: 'sphaera',
    });
  });

  it('breaks fault ties by word, then segment, then code', () => {
    const r = resolveCast(
      {
        words: [
          {
            word: 'lux',
            grade: 80,
            faults: [
              { code: 'shape', cost: 5, segment: 2 },
              { code: 'direction', cost: 5, segment: 2 },
            ],
          },
          { word: 'unda', grade: 80, faults: [{ code: 'aaa', cost: 5, segment: 0 }] },
        ],
      },
      lex,
    );
    expect(r.faults.map((f) => `${f.wordIndex}:${f.code}`)).toEqual(['0:direction', '0:shape', '1:aaa']);
  });

  it('has no primary fault on a clean cast', () => {
    expect(resolveCast({ words: at(100, 'lux', 'sphaera') }, lex).primaryFault).toBeNull();
  });

  it('rejects words outside the lexicon and grades outside 0 to 100', () => {
    expect(() => resolveCast({ words: at(80, 'glacies', 'sphaera') }, lex)).toThrow(/not in the lexicon/);
    expect(() => resolveCast({ words: at(101, 'lux', 'sphaera') }, lex)).toThrow(/0 to 100/);
    expect(() => resolveCast({ words: at(Number.NaN, 'lux', 'sphaera') }, lex)).toThrow(/0 to 100/);
  });

  // GAME-06: one determinism test. The engine reads no clock and no randomness (GAME-01).
  it('gives the same result for the same cast', () => {
    const cast = {
      words: [
        { word: 'aqua', grade: 77, faults: [{ code: 'shape', cost: 9, segment: 1 }] },
        { word: 'unda', grade: 91 },
        { word: 'magna', grade: 64 },
      ],
    };
    const ctx = { affinity: { aqua: 2 }, perks: [0.1] };
    expect(resolveCast(cast, lex, ctx)).toEqual(resolveCast(cast, lex, ctx));
    expect(resolveCast(cast, lex, ctx).rulesVersion).toBe(lex.rulesVersion);
  });
});
