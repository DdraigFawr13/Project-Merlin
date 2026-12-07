import { describe, expect, it } from 'vitest';
import {
  PRINTS_ASIDE_KEY,
  PRINTS_KEY,
  loadPrints,
  setPrintsAside,
  writePrints,
} from '../../src/game/voiceprints.ts';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};
const print = { word: 'ignis', takes: [[[1, 2]], [[1, 3]]], baseline: 1 };

describe('voice prints on the phone (GAME-05)', () => {
  it('start empty, and come back as written', () => {
    const s = memory();
    expect(loadPrints(s, 1)).toEqual({ ok: true, prints: [] });
    writePrints(s, [print], 1);
    expect(loadPrints(s, 1)).toEqual({ ok: true, prints: [print] });
  });

  it('are taught again after the voice rules change', () => {
    const s = memory();
    writePrints(s, [print], 1);
    expect(loadPrints(s, 2)).toEqual({ ok: true, prints: [] });
  });

  it('are never overwritten when unreadable: set aside first', () => {
    const s = memory();
    s.setItem(PRINTS_KEY, '{broken');
    expect(loadPrints(s, 1).ok).toBe(false);
    setPrintsAside(s);
    expect(s.m.get(PRINTS_ASIDE_KEY)).toBe('{broken');
    expect(loadPrints(s, 1)).toEqual({ ok: true, prints: [] });
  });
});

describe('voice prints with levels (P4.S3)', () => {
  it('keep levels, and refuse bad ones', () => {
    const s = memory();
    const withLevels = { ...print, levels: [[-40.5], [-41]] };
    writePrints(s, [withLevels], 1);
    expect(loadPrints(s, 1)).toEqual({ ok: true, prints: [withLevels] });
    s.setItem(
      PRINTS_KEY,
      JSON.stringify({ version: 1, rulesVersion: 1, prints: [{ ...print, levels: [['x']] }] }),
    );
    expect(loadPrints(s, 1).ok).toBe(false);
  });
});
