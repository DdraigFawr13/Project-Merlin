import { describe, expect, it } from 'vitest';
import {
  createWandReader,
  defaultWandReader,
  defaultWandSet,
  parseWandSet,
  beamInWorld,
  pathFromOrientation,
} from '../../src/engine/wand/index.ts';
import type { PathPoint } from '../../src/engine/wand/index.ts';
import { rng, swing, swingPath } from './synth.ts';
import type { Hand } from './synth.ts';

const gestures = defaultWandSet.gestures;
const read = (s: ReturnType<typeof swing>) => defaultWandReader.read(pathFromOrientation(s.samples));

function hand(r: () => number, kind: 'careful' | 'casual'): Hand {
  const casual = kind === 'casual';
  return {
    spanDeg: 40 + r() * 40,
    tilt: (r() - 0.5) * (casual ? 24 : 10),
    jitter: casual ? 0.6 : 0.2,
    wobble: casual ? 1.5 : 0.4,
    waves: 2 + r() * 2,
    durationMs: 900 + r() * 700,
    hold: r() < 0.5 ? 'flat' : 'upright',
  };
}

describe('motion to path', () => {
  it('turns a swing to the right into a path to the right, and up into up, in either hold', () => {
    for (const hold of ['flat', 'upright'] as const) {
      const right = swingPath(
        [
          [0, 50],
          [100, 50],
        ],
        { spanDeg: 60, hold },
      );
      const p = pathFromOrientation(right.samples);
      expect(p[p.length - 1].x).toBeCloseTo(60, 0);
      expect(Math.abs(p[p.length - 1].y)).toBeLessThan(1);
      const upward = swingPath(
        [
          [50, 0],
          [50, 100],
        ],
        { spanDeg: 50, hold },
      );
      const q = pathFromOrientation(upward.samples);
      expect(q[q.length - 1].y).toBeCloseTo(50, 0);
    }
  });

  it('aims the beam between the top edge and the back: level for a wand tipped 45 degrees', () => {
    const b = beamInWorld({ alpha: 0, beta: 45, gamma: 0 });
    expect(b.y).toBeCloseTo(1);
    expect(b.z).toBeCloseTo(0);
    // Turning the phone left about up (alpha grows) swings the beam to the west, which is left.
    expect(beamInWorld({ alpha: 20, beta: 45, gamma: 0 }).x).toBeLessThan(0);
  });

  it('draws the same swing whichever way the player faces', () => {
    const at = (alpha: number) =>
      pathFromOrientation([
        { t: 0, alpha, beta: 45, gamma: 0 },
        { t: 16, alpha: alpha - 20, beta: 55, gamma: 0 },
      ])[1];
    expect(at(170).x).toBeCloseTo(at(0).x);
    expect(at(-120).y).toBeCloseTo(at(0).y);
    expect(at(0).x).toBeGreaterThan(19);
    expect(at(0).y).toBeGreaterThan(9);
  });
});

describe('wand reader', () => {
  it.each(gestures.map((g) => [g.word, g] as const))(
    'reads a clean %s as itself and grades it well',
    (_, g) => {
      const r = read(swing(g, { spanDeg: 60, durationMs: (g.durationMs[0] + g.durationMs[1]) / 2 }));
      expect(r.word).toBe(g.word);
      expect(r.cast!.grade).toBeGreaterThanOrEqual(90);
    },
  );

  it('reads careful and casual hands right, flat or upright', () => {
    const wrong: string[] = [];
    let total = 0;
    for (const kind of ['careful', 'casual'] as const) {
      const r = rng(kind === 'careful' ? 7 : 11);
      for (const g of gestures)
        for (let k = 0; k < 20; k++) {
          total++;
          const got = read(swing(g, hand(r, kind), Math.floor(r() * 1e9))).word;
          if (got !== g.word) wrong.push(`${kind} ${g.word} as ${got}`);
        }
    }
    expect(total).toBe(280);
    // Careful and casual swings read right; a stray misread or two is allowed for casual ones.
    expect(wrong.filter((w) => w.startsWith('careful'))).toEqual([]);
    expect(wrong.length).toBeLessThanOrEqual(4);
  });

  it('does not read a gesture swung backwards as itself', () => {
    for (const w of ['ignis', 'aqua', 'sphaera']) {
      const g = gestures.find((x) => x.word === w)!;
      const back = swingPath([...g.points].reverse(), { spanDeg: 60 });
      expect(read(back).word).not.toBe(w);
    }
  });

  it('reads a swing that barely moved as nothing', () => {
    const g = gestures[0];
    const r = read(swing(g, { spanDeg: 4 }));
    expect(r.word).toBeNull();
    expect(r.cast).toBeNull();
  });

  it('names a shaky swing, a small one, a hasty one and a slow one', () => {
    const orbit = gestures.find((x) => x.word === 'sphaera')!;
    const codes = (h: Hand) =>
      read(swing(orbit, { spanDeg: 60, durationMs: 1500, ...h })).faults.map((f) => f.code);
    expect(codes({ jitter: 3 })).toContain('wand-shake');
    expect(codes({ spanDeg: 15 })).toContain('wand-small');
    expect(codes({ durationMs: 300 })).toContain('wand-fast');
    expect(codes({ durationMs: 5000 })).toContain('wand-slow');
    expect(codes({})).toEqual([]);
  });

  it('marks a bent motion as a path fault in the phase that went wrong', () => {
    // Murus with its left corner pulled up: the close of the motion is wrong.
    const bent: [number, number][] = [
      [50, 100],
      [100, 50],
      [50, 0],
      [0, 80],
      [50, 100],
    ];
    const r = read(swingPath(bent, { spanDeg: 60, durationMs: 1600 }));
    expect(r.word).toBe('murus');
    const f = r.faults.find((x) => x.code === 'wand-path');
    expect(f).toBeDefined();
    expect(f!.segment).toBe(2);
  });

  it('is deterministic: the same swing gives the same reading', () => {
    const s = swing(gestures[3], { jitter: 1, wobble: 1 }, 42);
    expect(read(s)).toEqual(read(s));
  });

  it('gives a trail in the 0-100 box for the screen', () => {
    const r = read(swing(gestures[0], { spanDeg: 70 }));
    for (const p of r.trail) {
      expect(p.x).toBeGreaterThanOrEqual(-0.5);
      expect(p.y).toBeLessThanOrEqual(100.5);
    }
  });

  it('checks its data at load', () => {
    expect(() => parseWandSet({ rulesVersion: 1, gestures: [] })).toThrow();
    const twice = { ...defaultWandSet, gestures: [gestures[0], gestures[0]] };
    expect(() => createWandReader(parseWandSet(twice))).toThrow(/twice/);
  });

  it('every gesture is a word the casting engine knows', async () => {
    const { defaultLexicon } = await import('../../src/engine/casting/index.ts');
    for (const g of gestures) expect(defaultLexicon.words.has(g.word)).toBe(true);
  });
});

export type { PathPoint };
