import { describe, expect, it } from 'vitest';
import { defaultRuneSet as set } from '../../src/engine/runes/index.ts';
import type { Point, RuneTemplate } from '../../src/engine/runes/index.ts';
import { practise } from '../../src/game/practice.ts';
import { buildReplay, defaultMentor, drawnUpTo, parseMentorData, say } from '../../src/mentor/index.ts';
import { casual, draw, rng } from '../runes/synth.ts';

const rune = (word: string): RuneTemplate => {
  const t = set.runes.find((r) => r.word === word);
  if (!t) throw new Error(word);
  return t;
};
const ignis = rune('ignis');
const mid = (t: RuneTemplate) => (t.durationMs[0] + t.durationMs[1]) / 2;
const reversed = (s: readonly Point[]) => [...s].reverse();
const trace = (strokes: readonly (readonly Point[])[], durationMs = mid(ignis)) =>
  draw(strokes, { durationMs });

const graderSource = import.meta.glob<string>('../../src/engine/runes/grade.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const graderCodes = [
  ...new Set([...Object.values(graderSource)[0].matchAll(/code: '([\w-]+)'/g)].map((m) => m[1])),
];

describe('mentor lines (data)', () => {
  it('has a line for every fault code the rune grader can emit', () => {
    expect(graderCodes.sort()).toEqual([
      'slant',
      'stroke-count',
      'stroke-direction',
      'stroke-order',
      'stroke-shape',
      'stroke-wobble',
      'too-fast',
      'too-slow',
      'vessel-open',
    ]);
    for (const code of graderCodes) expect(defaultMentor.lines[code]).toBeTruthy();
  });

  it('fills every placeholder in every line', () => {
    for (const code of Object.keys(defaultMentor.lines)) {
      const text = say(
        {
          template: ignis,
          fault: { code, cost: 5, segment: 1, word: 'ignis', wordIndex: 0 },
          drawnStrokes: 1,
          intended: rune('aqua'),
        },
        defaultMentor,
      ).text;
      expect(text, code).not.toMatch(/[{}]/);
    }
  });

  it('refuses data missing a required line', () => {
    expect(() => parseMentorData({ ordinals: [], lines: { clean: 'ok' } })).toThrow(/unreadable/);
  });
});

describe('practise: one fault named, with a replay', () => {
  it('praises a clean rune and marks nothing', () => {
    const r = practise(trace(ignis.strokes), ignis);
    expect(r).toMatchObject({ grade: 100, band: 'strong', faults: [], line: { key: 'clean' } });
    expect(r.replay?.ideal.some((s) => s.marked)).toBe(false);
    expect(r.replay?.whole).toBe(false);
  });

  it('names the out-of-turn stroke and marks it in the replay', () => {
    const r = practise(trace([ignis.strokes[1], ignis.strokes[0]]), ignis);
    expect(r.line.key).toBe('stroke-order');
    expect(r.line.text).toContain('second stroke');
    expect(r.line.text).toContain(ignis.hint);
    expect(r.replay?.ideal.map((s) => s.marked)).toEqual([false, true]);
  });

  it('names the stroke drawn backwards', () => {
    const r = practise(trace([ignis.strokes[0], reversed(ignis.strokes[1])]), ignis);
    expect(r.line).toEqual({
      key: 'stroke-direction',
      text: 'The second stroke of Ignis ran backwards. Start it where the line begins, at the dot.',
    });
  });

  it('names only the largest fault when there are several', () => {
    // Backwards (8) and far too slow (10): the mentor names the slow one, the largest.
    const r = practise(trace([ignis.strokes[0], reversed(ignis.strokes[1])], ignis.durationMs[1] * 3), ignis);
    expect(r.faults.map((f) => f.code)).toEqual(['too-slow', 'stroke-direction']);
    expect(r.line.key).toBe('too-slow');
    expect(r.line.text).toContain('within 3 seconds');
    expect(r.replay?.whole).toBe(true);
    expect(r.replay?.ideal.some((s) => s.marked)).toBe(false);
  });

  it('never changes the grade the grader gave', () => {
    const t = casual(ignis, rng(4));
    const r = practise(t, ignis);
    expect(r.grade).toBe(100 - r.faults.reduce((s, f) => s + f.cost, 0));
  });

  it('says when the rune read as a different one than chosen', () => {
    const r = practise(trace(ignis.strokes), rune('aqua'));
    expect(r.line.text).toBe('That read as Ignis, not Aqua. Look at the shape once more, then try again.');
    expect(r.replay).not.toBeNull();
  });

  it('asks for a retrace when the rune is unreadable, with no grade and no replay', () => {
    const r = practise({ strokes: [] }, ignis);
    expect(r).toMatchObject({ template: null, grade: null, replay: null, line: { key: 'unreadable' } });
  });

  it('gives the same line and replay for the same trace every time', () => {
    const t = casual(ignis, rng(11));
    expect(practise(t, ignis)).toEqual(practise(t, ignis));
  });
});

describe('replay geometry', () => {
  it('lays the ideal over the trace: same start point and size for a clean rune', () => {
    const t = trace(ignis.strokes);
    const r = buildReplay(t, ignis, null);
    const first = t.strokes[0][0];
    expect(r.ideal[0].points[0].x).toBeCloseTo(first.x, 0);
    expect(r.ideal[0].points[0].y).toBeCloseTo(first.y, 0);
    const [, , w, h] = r.box;
    expect(w).toBeGreaterThan(0);
    expect(h).toBeGreaterThan(0);
  });

  it('puts the rune ring around the ideal, inside the box (D-017)', () => {
    // draw() maps template x, y to 200 + 2x, 300 + 2y, so the template's circle (centre 50, 50,
    // radius 50) lands at (300, 400) with radius 100.
    const r = buildReplay(trace(ignis.strokes), ignis, null);
    expect(r.ring.cx).toBeCloseTo(300, 0);
    expect(r.ring.cy).toBeCloseTo(400, 0);
    expect(r.ring.r).toBeCloseTo(100, 0);
    const [x, y, w, h] = r.box;
    expect(x).toBeLessThan(r.ring.cx - r.ring.r);
    expect(y + h).toBeGreaterThan(r.ring.cy + r.ring.r);
    expect(x + w).toBeGreaterThan(r.ring.cx + r.ring.r);
  });

  it('plays the trace back by time, from the first touch to the last lift', () => {
    const t = trace(ignis.strokes, 1200);
    const r = buildReplay(t, ignis, null);
    expect(r.durationMs).toBe(1200);
    expect(drawnUpTo(r, 0)).toEqual([[{ x: t.strokes[0][0].x, y: t.strokes[0][0].y }]]);
    expect(drawnUpTo(r, r.durationMs).map((s) => s.length)).toEqual(t.strokes.map((s) => s.length));
  });
});

describe('lost points on the ink (D-020)', () => {
  it('marks the stroke that lost points, halfway along it, with its cost and Maren’s line', () => {
    // Flame drawn backwards: the player's second stroke loses the direction cost.
    const r = practise(trace([ignis.strokes[0], reversed(ignis.strokes[1])]), ignis);
    const marks = r.replay!.marks;
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({ drawn: 1, cost: set.grading.direction, named: true });
    expect(marks[0].faults[0].text).toBe(r.line.text);
    // draw() maps template (50, y) to x = 300; the flame's middle is at template y 50, so y 400.
    expect(marks[0].x).toBeCloseTo(300, 0);
    expect(marks[0].y).toBeCloseTo(400, 0);
  });

  it('gives a fault about the whole rune its own badge, and sorts the largest first', () => {
    // Swapped strokes (order, on the player's first stroke) drawn far too fast (the whole rune).
    const r = practise(trace([ignis.strokes[1], ignis.strokes[0]], 300), ignis);
    const marks = r.replay!.marks;
    expect(marks.map((m) => m.drawn)).toEqual([0, null]);
    expect(marks.map((m) => m.faults[0].code)).toEqual(['stroke-order', 'too-fast']);
    expect(marks[0].cost).toBeGreaterThanOrEqual(marks[1].cost);
    expect(marks.reduce((s, m) => s + m.cost, 0)).toBe(100 - r.grade!);
  });

  it('has no marks for a clean rune, and a short name for every fault code', () => {
    expect(practise(trace(ignis.strokes), ignis).replay!.marks).toEqual([]);
    for (const code of graderCodes) expect(defaultMentor.names[code], code).toBeTruthy();
    expect(defaultMentor.names['partly-known']).toBeTruthy();
  });
});
