import { describe, expect, it } from 'vitest';
import { band, potency, quality } from '../../src/engine/casting/index.ts';

// Numbers from docs/CONCEPT.md "Casting and grading" and "Spell grammar".
describe('grade bands', () => {
  it.each([
    [0, 'fizzle'],
    [59, 'fizzle'],
    [60, 'weak'],
    [74, 'weak'],
    [75, 'sound'],
    [89, 'sound'],
    [90, 'strong'],
    [100, 'strong'],
  ])('grade %i is %s', (grade, expected) => {
    expect(band(grade)).toBe(expected);
  });
});

describe('Q(g)', () => {
  it('is 0 below 60, 0.6 at 60, 1.0 at 89 and 1.25 from 90', () => {
    expect(quality(59)).toBe(0);
    expect(quality(60)).toBeCloseTo(0.6, 10);
    expect(quality(89)).toBeCloseTo(1.0, 10);
    expect(quality(90)).toBe(1.25);
    expect(quality(100)).toBe(1.25);
  });

  it('rises linearly between 60 and 89', () => {
    const step = quality(61) - quality(60);
    for (let g = 61; g <= 89; g++) expect(quality(g) - quality(g - 1)).toBeCloseTo(step, 10);
    expect(quality(75)).toBeCloseTo(0.6 + (0.4 * 15) / 29, 10);
  });
});

describe('potency formula', () => {
  it('multiplies B, M, Q, (1 + perks) and A', () => {
    expect(potency({ base: 10, power: 2, grade: 90, perks: 0.1, affinity: 2 })).toBeCloseTo(
      10 * 2 * 1.25 * 1.1 * 2,
      10,
    );
  });

  it('is 0 against an immune target and below a grade of 60', () => {
    expect(potency({ base: 10, power: 1, grade: 95, perks: 0, affinity: 0 })).toBe(0);
    expect(potency({ base: 10, power: 1, grade: 59, perks: 0, affinity: 1 })).toBe(0);
  });
});
