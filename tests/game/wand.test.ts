import { describe, expect, it } from 'vitest';
import { defaultWandSet, pathFromMotion, upFromGravity } from '../../src/engine/wand/index.ts';
import { castSwings, practiseSwing } from '../../src/game/wand.ts';
import { parseWandMentor, wandMentor } from '../../src/mentor/wand.ts';
import { swing, swingPath } from '../wand/synth.ts';
import type { Hand } from '../wand/synth.ts';

const g = (w: string) => defaultWandSet.gestures.find((x) => x.word === w)!;
const swung = (w: string, hand: Hand = {}) => {
  const s = swing(g(w), { spanDeg: 60, durationMs: (g(w).durationMs[0] + g(w).durationMs[1]) / 2, ...hand });
  return practiseSwing(pathFromMotion(s.samples, upFromGravity(s.gravity)));
};

describe('practice wand', () => {
  it('reads a clean swing and Maren says so', () => {
    const r = swung('sphaera');
    expect(r.gesture?.word).toBe('sphaera');
    expect(r.band).toBe('strong');
    expect(r.line.key).toBe('clean');
    expect(r.line.text).toContain('Orbit');
  });

  it('names the largest fault of a swing, with its phase', () => {
    const bent = swingPath(
      [
        [50, 100],
        [100, 50],
        [50, 0],
        [0, 80],
        [50, 100],
      ],
      { spanDeg: 60, durationMs: 1600 },
    );
    const r = practiseSwing(pathFromMotion(bent.samples, upFromGravity(bent.gravity)));
    expect(r.line.key).toBe('wand-path');
    expect(r.line.text).toContain('close of your Wall');
  });

  it('tells a swing that barely moved apart from one it could not read', () => {
    expect(swung('ignis', { spanDeg: 3 }).line.key).toBe('tiny');
    const scribble = swingPath(
      [
        [0, 0],
        [100, 100],
        [0, 100],
        [100, 0],
        [50, 50],
        [0, 30],
        [90, 60],
      ],
      { spanDeg: 60 },
    );
    expect(practiseSwing(pathFromMotion(scribble.samples, upFromGravity(scribble.gravity))).line.key).toBe(
      'unreadable',
    );
  });

  it('casts heart then vessel then Magna through the casting engine', () => {
    const s = castSwings([swung('ignis'), swung('sphaera'), swung('magna')]);
    expect(s.result.spell?.name).toBe('Ignis Sphaera Magna');
    expect(s.result.fizzled).toBe(false);
    expect(s.result.mana).toBeGreaterThan(0);
    expect(s.line.key).toBe('spell-clean');
  });

  it('costs a vessel swung before its heart, and the spell still casts', () => {
    const s = castSwings([swung('sphaera'), swung('aqua')]);
    expect(s.result.spell?.name).toBe('Aqua Sphaera');
    expect(s.result.primaryFault?.code).toBe('spell-order');
    expect(s.line.text).toContain('out of turn');
  });

  it('a heart alone makes no spell', () => {
    const s = castSwings([swung('lux')]);
    expect(s.result.fizzleReason).toBe('grammar');
    expect(s.line.key).toBe('grammar');
  });

  it("checks Maren's wand lines at load", () => {
    expect(() => parseWandMentor({ phases: [], lines: {} })).toThrow(/missing line/);
    expect(Object.keys(wandMentor.names)).toContain('wand-shake');
  });
});
