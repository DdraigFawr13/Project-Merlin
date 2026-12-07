import { describe, expect, it } from 'vitest';

// The wand reader stays standalone like the rune reader (AGENTS.md "Project rules"): no story
// state, no UI, no clock or randomness (GAME-01). Imports reach only its own folder, the casting
// engine's types and the wand data.
const sources = import.meta.glob<string>('../../src/engine/wand/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const files = Object.entries(sources);
const importsOf = (src: string) =>
  [...src.matchAll(/(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
const allowed = new Set(['../../data/wand.json', '../casting/types.ts']);

describe('wand reader is standalone', () => {
  it('has source files and imports to check', () => {
    expect(files.length).toBeGreaterThan(3);
    expect(files.flatMap(([, src]) => importsOf(src))).toContain('../../data/wand.json');
  });

  it.each(files)('%s imports only its own folder, the casting types and the wand data', (_, src) => {
    expect(src).not.toMatch(/import\(|require\(/);
    for (const spec of importsOf(src)) expect(allowed.has(spec) || /^\.\/[\w-]+\.ts$/.test(spec)).toBe(true);
  });

  it.each(files)('%s reads no clock and no randomness', (_, src) => {
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/);
  });
});
