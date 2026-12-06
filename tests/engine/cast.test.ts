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

  it('uses the mean of the word grades, rounded', () => {
    expect(resolveCast({ words: [...at(89, 'lux'), ...at(90, 'sphaera')] }, lex).grade).toBe(90);
    expect(resolveCast({ words: [...at(70, 'lux'), ...at(81, 'sphaera')] }, lex).grade).toBe(76);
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
    ['form before element', ['sphaera', 'ignis']],
    ['no form', ['ignis']],
    ['no element', ['sphaera', 'magna']],
    ['two elements', ['ignis', 'aqua', 'sphaera']],
    ['power before form', ['ignis', 'magna', 'sphaera']],
    ['no words', []],
  ])('fizzles on bad grammar: %s', (_, ids) => {
    const r = resolveCast({ words: at(95, ...ids) }, lex);
    expect(r).toMatchObject({ spell: null, fizzled: true, fizzleReason: 'grammar', potency: 0 });
    expect(r.critical).toBe(false);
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
    expect(part).toMatchObject({ fizzled: false, grade: 85, band: 'sound', mana: full.mana });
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
    expect(r.grade).toBe(40); // (80 + max(0, 10 - 15)) / 2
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
    expect(() => resolveCast({ words: at(80, 'ventus', 'sphaera') }, lex)).toThrow(/not in the lexicon/);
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
