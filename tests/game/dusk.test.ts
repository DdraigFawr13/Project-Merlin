import { describe, expect, it } from 'vitest';
import type { CastResult } from '../../src/engine/casting/index.ts';
import { coarsePlace, duskWindow, judgeDusk, keepDusk, localDay, sunsetUtc } from '../../src/game/dusk.ts';
import type { DuskSetting, Now } from '../../src/game/dusk.ts';
import { newProgress, progressRules as rules } from '../../src/game/progress.ts';

const MIN = 60_000;
const at = (iso: string, offsetMin = 0): Now => ({ ms: Date.parse(iso), offsetMin });
const near = (ms: number | null, iso: string) => {
  expect(ms).not.toBeNull();
  expect(Math.abs(ms! - Date.parse(iso)) / MIN).toBeLessThan(3);
};
const lux: CastResult = {
  rulesVersion: 2,
  spell: { element: 'lux', form: 'sphaera', name: 'Lux Sphaera' },
  grade: 80,
  band: 'sound',
  fizzled: false,
  fizzleReason: null,
  critical: false,
  faults: [],
  primaryFault: null,
  potency: 8,
  mana: 5,
};

describe('sunset', () => {
  // Published sunset times (timeanddate.com), within 3 minutes.
  it('matches known sunsets north, south, east and west', () => {
    near(sunsetUtc(2024, 6, 21, 51.5074, -0.1278), '2024-06-21T20:21Z'); // London, 21:21 BST
    near(sunsetUtc(2024, 12, 21, 51.5074, -0.1278), '2024-12-21T15:53Z'); // London, 15:53 GMT
    near(sunsetUtc(2024, 6, 21, 37.77, -122.42), '2024-06-22T03:35Z'); // San Francisco, 20:35 PDT
    near(sunsetUtc(2024, 3, 20, -33.87, 151.21), '2024-03-20T08:07Z'); // Sydney, 19:07 AEDT
  });

  it('has no sunset in polar summer or polar night', () => {
    expect(sunsetUtc(2024, 6, 21, 69.65, 18.96)).toBeNull(); // Tromsø
    expect(sunsetUtc(2024, 12, 21, 69.65, 18.96)).toBeNull();
  });
});

describe('dusk window', () => {
  it('uses the local day, so a western evening after UTC midnight still finds that day', () => {
    // 20:30 PDT on 21 June is 03:30 UTC on 22 June; offset +420 minutes.
    const now = at('2024-06-22T03:30Z', 420);
    expect(localDay(now)).toBe('2024-06-21');
    const w = duskWindow({ kind: 'place', lat: 37.8, lon: -122.4 }, now)!;
    near(w.sunset, '2024-06-22T03:35Z');
    expect(w.closes - w.opens).toBe(2 * rules.dusk.windowMinutes * MIN);
  });

  it('takes a set time as minutes after local midnight', () => {
    const w = duskWindow({ kind: 'time', minutes: 18 * 60 }, at('2026-12-06T10:00Z', -60))!; // UTC+1
    expect(new Date(w.sunset).toISOString()).toBe('2026-12-06T17:00:00.000Z');
  });

  it('rounds a place to 0.1 degree before it is kept', () => {
    expect(coarsePlace(51.50741, -0.12783)).toEqual({ kind: 'place', lat: 51.5, lon: -0.1 });
  });
});

describe('the ritual', () => {
  const setting: DuskSetting = { kind: 'time', minutes: 18 * 60 };
  const inWindow = at('2026-12-06T18:10Z');

  it('is kept by a Lux spell inside the window, once a local day', () => {
    const p = newProgress();
    expect(judgeDusk(p, lux, setting, inWindow)).toBe('kept');
    const kept = keepDusk(p, inWindow);
    expect(kept.xp).toBe(rules.dusk.xp);
    expect(kept.dusk).toEqual({ lastDay: '2026-12-06', kept: 1 });
    expect(judgeDusk(kept, lux, setting, at('2026-12-06T18:12Z'))).toBe('already');
    expect(keepDusk(kept, inWindow)).toBe(kept);
    expect(judgeDusk(kept, lux, setting, at('2026-12-07T17:50Z'))).toBe('kept');
  });

  it('says why a cast does not count', () => {
    const p = newProgress();
    expect(judgeDusk(p, lux, setting, at('2026-12-06T18:16Z'))).toBe('outside');
    expect(judgeDusk(p, lux, null, inWindow)).toBe('no-dusk');
    const ignis = { ...lux, spell: { element: 'ignis', form: 'sphaera', name: 'Ignis Sphaera' } };
    expect(judgeDusk(p, ignis, setting, inWindow)).toBe('not-lux');
    expect(judgeDusk(p, { ...lux, fizzled: true, band: 'fizzle' }, setting, inWindow)).toBe('fizzled');
  });
});
