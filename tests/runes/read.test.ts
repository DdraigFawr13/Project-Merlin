import { describe, expect, it } from 'vitest';
import { defaultLexicon, resolveCast } from '../../src/engine/casting/index.ts';
import { defaultReader as reader, defaultRuneSet as set, readCast } from '../../src/engine/runes/index.ts';
import type { Point, RuneTemplate } from '../../src/engine/runes/index.ts';
import { casual, draw, rng, sloppy } from './synth.ts';

const rune = (word: string): RuneTemplate => {
  const t = set.runes.find((r) => r.word === word);
  if (!t) throw new Error(word);
  return t;
};
const ignis = rune('ignis');
const mid = (t: RuneTemplate) => (t.durationMs[0] + t.durationMs[1]) / 2;
const clean = (t: RuneTemplate) => draw(t.strokes, { durationMs: mid(t) });
const reversed = (s: readonly Point[]) => [...s].reverse();

describe('rune data', () => {
  it('has a rune for every slice word in the lexicon', () => {
    expect(set.runes.map((r) => r.word).sort()).toEqual([...defaultLexicon.words.keys()].sort());
  });
});

describe('recognising runes ($Q)', () => {
  it.each(set.runes.map((r) => [r.word, r] as const))(
    'reads a clean %s at grade 100 with no faults',
    (word, t) => {
      const r = reader.read(clean(t));
      expect(r.word).toBe(word);
      expect(r.cast).toEqual({ word, grade: 100, faults: [] });
    },
  );

  it('picks the intended rune in at least 95% of casual, deliberate traces (spec success line)', () => {
    // Built traces only: real phone traces from Morgan replace this as the evidence (VER-07).
    const rand = rng(2026);
    let right = 0;
    let total = 0;
    for (const t of set.runes) {
      for (let i = 0; i < 40; i++, total++) if (reader.read(casual(t, rand)).word === t.word) right++;
    }
    expect(right / total).toBeGreaterThanOrEqual(0.95);
  });

  it('keeps Strong for careful hands: a careless hand reaches it on at most a quarter of runes (D-015)', () => {
    // Built traces only (VER-07). Under the old D-011 costs this hand was Strong on 67% of runes.
    const rand = rng(7);
    let strong = 0;
    let read = 0;
    for (const t of set.runes) {
      for (let i = 0; i < 40; i++) {
        const cast = reader.read(sloppy(t, rand)).cast;
        if (!cast) continue;
        read++;
        if (cast.grade >= 90) strong++;
      }
    }
    expect(read).toBeGreaterThan(200);
    expect(strong / read).toBeLessThanOrEqual(0.25);
  });

  it('reads a rune drawn in the wrong order or direction as the same rune', () => {
    expect(reader.read(draw([ignis.strokes[1], ignis.strokes[0]])).word).toBe('ignis');
    expect(reader.read(draw([reversed(ignis.strokes[0]), reversed(ignis.strokes[1])])).word).toBe('ignis');
  });

  it('reads a scribble, a tap and an empty trace as unreadable', () => {
    const zigzag = [
      [0, 0],
      [50, 10],
      [5, 40],
      [60, 60],
      [0, 90],
    ].map(([x, y], i) => ({ x, y, t: i * 100 }));
    expect(reader.read({ strokes: [zigzag] })).toMatchObject({ word: null, cast: null });
    const tap = [
      { x: 10, y: 10, t: 0 },
      { x: 12, y: 11, t: 60 },
    ];
    expect(reader.read({ strokes: [tap] })).toMatchObject({ word: null, cast: null });
    expect(reader.read({ strokes: [] })).toMatchObject({ word: null, cast: null });
  });
});

describe('grading runes stroke by stroke', () => {
  const faultsOf = (strokes: readonly (readonly Point[])[], durationMs = mid(ignis)) => {
    const cast = reader.read(draw(strokes, { durationMs })).cast;
    if (!cast) throw new Error('rune was unreadable');
    return { ...cast, faults: cast.faults ?? [] };
  };

  it('grades a wrong stroke order down but still casts', () => {
    expect(faultsOf([ignis.strokes[1], ignis.strokes[0]])).toEqual({
      word: 'ignis',
      grade: 100 - set.grading.order,
      // The template's second stroke was the player's first (drawn 0), for the marks on the ink.
      faults: [{ code: 'stroke-order', cost: set.grading.order, segment: 1, drawn: 0 }],
    });
  });

  it('names the stroke drawn backwards', () => {
    expect(faultsOf([ignis.strokes[0], reversed(ignis.strokes[1])]).faults).toEqual([
      { code: 'stroke-direction', cost: set.grading.direction, segment: 1, drawn: 1 },
    ]);
  });

  it('names the stroke that bends instead of rising straight from the bowl', () => {
    // Ignis (D-017): stroke 1 the bowl, stroke 2 the flame from the bowl's bottom straight up.
    const [bottom, tip] = ignis.strokes[1];
    const curled = [bottom, { x: 64, y: 62 }, { x: 62, y: 38 }, tip];
    const r = faultsOf([ignis.strokes[0], curled]);
    expect(r.faults).toHaveLength(1);
    expect(r.faults[0]).toMatchObject({ code: 'stroke-shape', segment: 1 });
    expect(r.grade).toBe(100 - r.faults[0].cost);
  });

  it('names the stroke that shakes, and lets a smooth one pass (P2.S4)', () => {
    // The flame drawn with a tremor: many small waves along it. The bowl stays smooth.
    const shaky = draw(ignis.strokes, { durationMs: mid(ignis), wobble: 5, waves: 6 }, rng(3));
    const bowlOnly = {
      strokes: [draw([ignis.strokes[0]], { durationMs: 900 }).strokes[0], shaky.strokes[1]],
    };
    const r = reader.read(bowlOnly).cast;
    expect((r?.faults ?? []).map((f) => [f.code, f.segment])).toContainEqual(['stroke-wobble', 1]);
    expect((r?.faults ?? []).some((f) => f.code === 'stroke-wobble' && f.segment === 0)).toBe(false);
    // One smooth bend along a stroke is a shape matter, never a wobble.
    const bent = reader.read(
      draw(ignis.strokes, { durationMs: mid(ignis), wobble: 5, waves: 1 }, rng(3)),
    ).cast;
    expect((bent?.faults ?? []).some((f) => f.code === 'stroke-wobble')).toBe(false);
  });

  it('forgives a rune drawn a little wider or taller than the pattern (P2.S4)', () => {
    const wide = ignis.strokes.map((s) =>
      s.map((p) => ({ x: 50 + (p.x - 50) * 1.1, y: 50 + (p.y - 50) * 0.92 })),
    );
    expect(faultsOf(wide).faults).toEqual([]);
  });

  it('names a slant on its own instead of blaming every stroke', () => {
    // Lux: its tilt is measured at the full 15°; curved glyphs measure about 0.3° less after resampling.
    const lux = rune('lux');
    const r = reader.read(draw(lux.strokes, { durationMs: mid(lux), slant: 15 })).cast;
    const { slantTolerance, slantPerDegree } = set.grading;
    expect(r?.faults).toEqual([{ code: 'slant', cost: Math.round((15 - slantTolerance) * slantPerDegree) }]);
  });

  it('gives a circle no slant fault, whichever way round it is turned', () => {
    const sphaera = rune('sphaera');
    expect(reader.read(draw(sphaera.strokes, { durationMs: mid(sphaera), slant: 15 })).cast?.faults).toEqual(
      [],
    );
  });

  it('grades a rune drawn too fast or too slow', () => {
    const [min, max] = ignis.durationMs;
    expect(faultsOf(ignis.strokes, min / 2).faults).toEqual([
      { code: 'too-fast', cost: Math.round(set.grading.durationMax / 2) },
    ]);
    expect(faultsOf(ignis.strokes, max * 3).faults).toEqual([
      { code: 'too-slow', cost: set.grading.durationMax },
    ]);
  });

  it('grades a missing stroke as a stroke-count fault', () => {
    const joined = [[...ignis.strokes[0], ignis.strokes[1][0]]];
    expect(faultsOf(joined).faults[0]).toEqual({ code: 'stroke-count', cost: set.grading.strokeCount });
  });

  it('grades the same trace the same way every time', () => {
    const trace = casual(ignis, rng(9));
    expect(reader.read(trace)).toEqual(reader.read(trace));
  });
});

describe('reading a cast for the casting engine', () => {
  it('hands resolveCast the words in drawn order with grades and faults', () => {
    const traces = [draw(ignis.strokes, { durationMs: mid(ignis), slant: 12 }), clean(rune('sphaera'))];
    const read = readCast(reader, traces);
    expect(read.cast).not.toBeNull();
    const result = resolveCast(read.cast!, defaultLexicon);
    expect(result.spell?.name).toBe('Ignis Sphaera');
    expect(result.primaryFault).toMatchObject({ code: 'slant', word: 'ignis', wordIndex: 0 });
    const slant = Math.round((12 - set.grading.slantTolerance) * set.grading.slantPerDegree);
    // D-020: half the mean, half the weakest; the leaning rune is under 90, so not Strong.
    const mean = (100 - slant + 100) / 2;
    expect(result.grade).toBe(Math.min(89, Math.round((mean + 100 - slant) / 2)));
  });

  it('reports the first unreadable rune instead of guessing', () => {
    const tap = { strokes: [[{ x: 0, y: 0, t: 0 }]] };
    expect(readCast(reader, [clean(ignis), tap])).toMatchObject({ cast: null, unreadable: 1 });
  });
});
