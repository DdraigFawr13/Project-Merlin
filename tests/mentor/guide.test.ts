import { describe, expect, it } from 'vitest';
import { defaultRuneSet } from '../../src/engine/runes/index.ts';
import { buildGuide, markAt, smoothPath } from '../../src/mentor/index.ts';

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

  it('puts each number just outside its stroke start, clear of every line and other number', () => {
    for (const shape of [tri, star, ...['ignis', 'lux', 'magna', 'aqua'].map((w) => rune(w).strokes)]) {
      const guide = buildGuide(shape);
      guide.forEach((g, i) => {
        const start = shape[i][0];
        // Close to its own start...
        expect(Math.hypot(g.badge.x - start.x, g.badge.y - start.y)).toBeCloseTo(12, 6);
        // ...but off every line, and apart from the numbers before it.
        for (const s of shape)
          for (const p of s) expect(Math.hypot(g.badge.x - p.x, g.badge.y - p.y)).toBeGreaterThan(6);
        for (const o of guide.slice(0, i))
          expect(Math.hypot(g.badge.x - o.badge.x, g.badge.y - o.badge.y)).toBeGreaterThan(17.9);
      });
    }
  });

  it('sets a number on the side of its start that faces away from the glyph', () => {
    // The star's vertical stroke starts at the top, so its number sits above the top.
    const [first] = buildGuide(star);
    expect(first.badge.y).toBeLessThan(0);
    expect(first.badge.x).toBeCloseTo(50, 6);
  });

  it('gives each stroke one arrow halfway along, and none on a short stroke', () => {
    const [circle] = buildGuide(rune('sphaera').strokes);
    expect(circle.arrows).toHaveLength(1);
    const [, second] = buildGuide(tri);
    expect(second.arrows).toHaveLength(1);
    expect(second.arrows[0].x).toBeCloseTo(70, 6);
    expect(second.arrows[0].y).toBeCloseTo(50, 6);
    const [stub] = buildGuide([
      [
        { x: 40, y: 50 },
        { x: 60, y: 50 },
      ],
    ]);
    expect(stub.arrows).toHaveLength(0);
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

  it('draws gentle bends as one smooth curve and keeps sharp corners sharp (P2.S4)', () => {
    const nums = (d: string) => d.match(/-?\d+\.\d/g)!.map(Number);
    // A quarter circle: every piece is a curve whose handles leave each point along the arc.
    const arc = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 6) * (Math.PI / 2);
      return { x: 50 + 40 * Math.cos(a), y: 50 + 40 * Math.sin(a) };
    });
    const d = smoothPath(arc);
    expect(d.match(/C/g)).toHaveLength(6);
    // At an inner point the incoming and outgoing handles line up (no kink).
    const v = nums(d);
    const [inX, inY, px, py, outX, outY] = [v[4], v[5], v[6], v[7], v[8], v[9]];
    const cross = (px - inX) * (outY - py) - (py - inY) * (outX - px);
    expect(Math.abs(cross)).toBeLessThan(1);
    // A crown peak: both handles at the peak sit on the straight lines, so the point stays sharp.
    const peak = smoothPath([
      { x: 0, y: 100 },
      { x: 50, y: 0 },
      { x: 100, y: 100 },
    ]);
    const w = nums(peak);
    expect(w.slice(2, 4)).toEqual([8.3, 83.3]);
    expect(w.slice(4, 6)).toEqual([41.7, 16.7]);
  });
});
