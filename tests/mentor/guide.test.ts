import { describe, expect, it } from 'vitest';
import { defaultRuneSet } from '../../src/engine/runes/index.ts';
import { buildGuide, markAt } from '../../src/mentor/index.ts';

const rune = (word: string) => defaultRuneSet.runes.find((r) => r.word === word)!;
// Fixed shapes, so the geometry tests do not move when the rune designs change.
const tri = [
  [
    { x: 50, y: 5 },
    { x: 10, y: 95 },
    { x: 90, y: 95 },
  ],
  [
    { x: 50, y: 5 },
    { x: 90, y: 95 },
  ],
];
const star = [
  [
    { x: 50, y: 0 },
    { x: 50, y: 100 },
  ],
  [
    { x: 0, y: 50 },
    { x: 100, y: 50 },
  ],
  [
    { x: 15, y: 15 },
    { x: 85, y: 85 },
  ],
];

describe('rune guide (stroke order and direction)', () => {
  it('points every arrow the way the stroke is drawn', () => {
    // Stroke 2 runs from the tip (50, 5) down to the base (90, 95).
    const [, second] = buildGuide(tri);
    const down = (Math.atan2(90, 40) * 180) / Math.PI;
    for (const a of [...second.arrows, second.end]) expect(a.angle).toBeCloseTo(down, 6);
    // Drawn the other way, the arrows turn round.
    const [back] = buildGuide([[...tri[1]].reverse()]);
    expect(back.end.angle).toBeCloseTo(down - 180, 6);
  });

  it('puts each number at its stroke start, moved along when two strokes start together', () => {
    const [first, second] = buildGuide(tri);
    expect(first.badge).toEqual({ x: 50, y: 5 });
    expect(Math.hypot(second.badge.x - first.badge.x, second.badge.y - first.badge.y)).toBeGreaterThanOrEqual(
      20,
    );
    // Strokes that start apart keep each number on its own start.
    expect(buildGuide(star).map((g) => g.badge)).toEqual(star.map((s) => ({ x: s[0].x, y: s[0].y })));
  });

  it('gives a long stroke more arrows than a short one', () => {
    const [circle] = buildGuide(rune('sphaera').strokes);
    const [, short] = buildGuide(tri);
    expect(circle.arrows.length).toBeGreaterThan(short.arrows.length);
    expect(short.arrows.length).toBeGreaterThanOrEqual(1);
  });

  it('finds the point and heading at a distance along a polyline', () => {
    const l = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ];
    expect(markAt(l, 5)).toEqual({ x: 5, y: 0, angle: 0 });
    expect(markAt(l, 15)).toEqual({ x: 10, y: 5, angle: 90 });
  });
});
