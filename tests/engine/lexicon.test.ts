import { describe, expect, it } from 'vitest';
import { defaultLexicon, parseLexicon } from '../../src/engine/casting/index.ts';

describe('lexicon', () => {
  it('loads the slice words from data', () => {
    expect([...defaultLexicon.words.keys()].sort()).toEqual([
      'aqua',
      'ignis',
      'lux',
      'magna',
      'sphaera',
      'unda',
    ]);
    expect(defaultLexicon.words.get('magna')).toMatchObject({ slot: 'power', costMultiplier: 3 });
  });

  it.each([
    ['not an object', null, /not an object/],
    ['no rulesVersion', { words: [] }, /rulesVersion/],
    ['bad slot', { rulesVersion: 1, words: [{ id: 'x', name: 'X', slot: 'colour', mana: 1 }] }, /bad slot/],
    [
      'form without base',
      { rulesVersion: 1, words: [{ id: 'x', name: 'X', slot: 'form', mana: 1 }] },
      /"base"/,
    ],
    [
      'negative mana',
      { rulesVersion: 1, words: [{ id: 'x', name: 'X', slot: 'element', mana: -1 }] },
      /"mana"/,
    ],
    [
      'duplicate id',
      {
        rulesVersion: 1,
        words: [
          { id: 'x', name: 'X', slot: 'element', mana: 1 },
          { id: 'x', name: 'X', slot: 'element', mana: 1 },
        ],
      },
      /twice/,
    ],
  ])('rejects %s', (_, raw, message) => {
    expect(() => parseLexicon(raw)).toThrow(message);
  });
});
