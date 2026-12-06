import { describe, expect, it } from 'vitest';

// The rune recogniser stays standalone like the casting engine (AGENTS.md "Project rules"): no
// story state, no UI, no clock or randomness (GAME-01). Its imports may reach only its own
// folder, the casting engine's types and the rune data.
const sources = import.meta.glob<string>('../../src/engine/runes/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const files = Object.entries(sources);

const importsOf = (src: string) =>
  [...src.matchAll(/(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
const allowed = new Set(['../../data/runes.json', '../casting/types.ts']);

describe('rune recogniser is standalone', () => {
  it('has source files and imports to check', () => {
    expect(files.length).toBeGreaterThan(4);
    expect(files.flatMap(([, src]) => importsOf(src))).toContain('../../data/runes.json');
  });

  it.each(files)('%s imports only its own folder, the casting types and the rune data', (_, src) => {
    expect(src).not.toMatch(/import\(|require\(/);
    for (const spec of importsOf(src)) expect(allowed.has(spec) || /^\.\/[\w-]+\.ts$/.test(spec)).toBe(true);
  });

  it.each(files)('%s reads no clock and no randomness', (_, src) => {
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/);
  });
});
