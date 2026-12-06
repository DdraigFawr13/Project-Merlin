import { describe, expect, it } from 'vitest';
import runesData from '../../src/data/runes.json';
import { parseRuneSet } from '../../src/engine/runes/index.ts';

const withRune = (patch: Record<string, unknown>) => ({
  ...runesData,
  runes: [{ ...runesData.runes[0], ...patch }],
});

describe('parseRuneSet', () => {
  it('loads the slice runes', () => {
    expect(parseRuneSet(runesData).runes).toHaveLength(runesData.runes.length);
  });

  it.each([
    ['a stroke with one point', { strokes: [[[0, 0]]] }, /under 2 points/],
    ['a bad point', { strokes: [[[0, 0], [1]]] }, /not \[x, y\]/],
    ['a duration band the wrong way round', { durationMs: [900, 300] }, /durationMs/],
    ['a non-boolean slant', { slant: 'no' }, /slant/],
  ])('rejects %s', (_, patch, message) => {
    expect(() => parseRuneSet(withRune(patch))).toThrow(message);
  });

  it('rejects a rune listed twice', () => {
    expect(() => parseRuneSet({ ...runesData, runes: [runesData.runes[0], runesData.runes[0]] })).toThrow(
      /twice/,
    );
  });

  it('rejects a missing grading cost', () => {
    const { order: _order, ...grading } = runesData.grading;
    expect(() => parseRuneSet({ ...runesData, grading })).toThrow(/"order"/);
  });
});
