import { describe, expect, it } from 'vitest';

// The voice recogniser stays standalone like the casting engine (AGENTS.md "Project rules"): no
// story state, no UI, no clock or randomness (GAME-01). Its imports may reach only its own
// folder, the casting engine's types and the voice data.
const sources = import.meta.glob<string>('../../src/engine/voice/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const files = Object.entries(sources);
const importsOf = (src: string) =>
  [...src.matchAll(/(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
const allowed = new Set(['../../data/voice.json', '../casting/types.ts']);

describe('voice recogniser is standalone', () => {
  it('has source files and imports to check', () => {
    expect(files.length).toBeGreaterThan(4);
    expect(files.flatMap(([, src]) => importsOf(src))).toContain('../../data/voice.json');
  });

  it.each(files)('%s imports only its own folder, the casting types and the voice data', (_, src) => {
    expect(src).not.toMatch(/import\(|require\(/);
    for (const spec of importsOf(src)) expect(allowed.has(spec) || /^\.\/[\w-]+\.ts$/.test(spec)).toBe(true);
  });

  it.each(files)('%s reads no clock, no randomness and no microphone', (_, src) => {
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now|getUserMedia|fetch\(/);
  });
});
