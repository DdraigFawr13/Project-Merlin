import { describe, expect, it } from 'vitest';

// The casting engine must stay standalone (AGENTS.md "Project rules"): no story state, no UI,
// no clock or randomness (GAME-01). Its imports may reach only its own folder and the word data.
const sources = import.meta.glob<string>('../../src/engine/casting/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const files = Object.entries(sources);

const importsOf = (src: string) =>
  [...src.matchAll(/(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);

describe('casting engine is standalone', () => {
  it('has source files and imports to check', () => {
    expect(files.length).toBeGreaterThan(3);
    expect(files.flatMap(([, src]) => importsOf(src))).toContain('../../data/words.json');
  });

  it.each(files)('%s imports only its own folder and the word data', (_, src) => {
    expect(src).not.toMatch(/import\(|require\(/);
    const specs = importsOf(src);
    for (const spec of specs)
      expect(spec === '../../data/words.json' || /^\.\/[\w-]+\.ts$/.test(spec)).toBe(true);
  });

  it.each(files)('%s reads no clock and no randomness', (_, src) => {
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/);
  });
});
