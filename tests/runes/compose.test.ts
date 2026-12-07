import { describe, expect, it } from 'vitest';
import { defaultRuneSet as set, notch, settleMark, vesselFrame } from '../../src/engine/runes/index.ts';

const unda = set.runes.find((r) => r.word === 'unda')!;
// The Unda arc drawn at 3 px per unit, moved to (100, 200).
const drawn = unda.strokes.map((s) => s.map((p) => ({ x: 100 + 3 * p.x, y: 200 + 3 * p.y })));

describe('heart and vessel frame (D-020)', () => {
  it('maps the drawn vessel back onto its template, and back again', () => {
    const f = vesselFrame(drawn, unda);
    expect(f.k).toBeCloseTo(1 / 3, 6);
    // The ring centre (50, 50) of an arc open at the bottom is not its box centre, yet maps right.
    expect(f.toPx({ x: 50, y: 50 })).toEqual({ x: expect.closeTo(250, 6), y: expect.closeTo(350, 6) });
    const p = { x: 123, y: 456 };
    const back = f.toPx(f.toBox(p));
    expect(back.x).toBeCloseTo(p.x, 6);
    expect(back.y).toBeCloseTo(p.y, 6);
  });

  it('settles power at 12 o’clock, a target at 3 and any other mark at 9', () => {
    expect([notch('power'), notch('target'), notch('other')]).toEqual([
      { x: 50, y: 10 },
      { x: 90, y: 50 },
      { x: 10, y: 50 },
    ]);
    const crown = [
      [
        { x: 0, y: 0 },
        { x: 44, y: 22 },
      ],
    ];
    const f = vesselFrame(drawn, unda);
    const m = settleMark(crown, 'power', f);
    expect(m.from).toEqual({ x: 22, y: 11 });
    expect(m.to).toEqual({ x: expect.closeTo(250, 6), y: expect.closeTo(230, 6) });
    expect(m.scale).toBeCloseTo((22 / 44) * 3, 6); // 22 units across, 3 px per unit
  });
});
