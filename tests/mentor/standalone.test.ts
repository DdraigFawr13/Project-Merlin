import { describe, expect, it } from 'vitest';

// The mentor only describes results (GAME-03): it reads no clock or randomness and imports no UI.
const sources = import.meta.glob<string>(
  [
    '../../src/mentor/*.ts',
    '../../src/game/practice.ts',
    '../../src/game/wand.ts',
    '../../src/game/voice.ts',
  ],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

describe('mentor is pure', () => {
  it('has source files to check', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(3);
  });

  it.each(Object.entries(sources))('%s reads no clock or randomness and imports no UI', (_, src) => {
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/);
    expect(src).not.toMatch(/\.svelte['"]/);
  });
});
