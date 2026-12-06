// The dusk ritual (P1.S6): cast a Lux spell within 15 minutes of local sunset, once a local day,
// for XP and a count of dusks kept. A missed day costs nothing (CONCEPT "Rituals"). Pure: the
// caller passes the time and the time-zone offset in, so the clock is never read here (GAME-01).
import type { CastResult } from '../engine/casting/index.ts';
import { progressRules } from './progress.ts';
import type { Progress, ProgressRules } from './progress.ts';

/**
 * Where dusk comes from. A place is rounded to 0.1 degree (about 11 km) and never leaves the
 * phone; a time is the player's own dusk, in minutes after local midnight (D-014, proposed).
 */
export type DuskSetting = { kind: 'place'; lat: number; lon: number } | { kind: 'time'; minutes: number };

/** The current instant and the time-zone offset (Date.getTimezoneOffset: minutes, UTC minus local). */
export interface Now {
  ms: number;
  offsetMin: number;
}

const MIN = 60_000;
const DAY = 86_400_000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Round a place to 0.1 degree before it is kept. */
export function coarsePlace(lat: number, lon: number): DuskSetting {
  const r = (v: number) => Math.round(v * 10) / 10;
  return { kind: 'place', lat: r(lat), lon: r(lon) };
}

/** The player's local calendar day, such as "2026-12-06". */
export function localDay(now: Now): string {
  return new Date(now.ms - now.offsetMin * MIN).toISOString().slice(0, 10);
}

/** UTC milliseconds of local midnight that starts `now`'s local day. */
function localMidnight(now: Now): number {
  const local = now.ms - now.offsetMin * MIN;
  return local - mod(local, DAY) + now.offsetMin * MIN;
}

/**
 * Sunset for a calendar date at a place, as UTC milliseconds; null when the sun does not set or
 * does not rise that day (polar summer or winter). The sunrise/sunset algorithm of the Almanac for
 * Computers (US Naval Observatory, 1990), zenith 90.833 degrees; own implementation, accurate to
 * a few minutes, which is enough for a 15-minute window.
 */
export function sunsetUtc(year: number, month: number, day: number, lat: number, lon: number): number | null {
  const midnight = Date.UTC(year, month - 1, day);
  const n = Math.round((midnight - Date.UTC(year, 0, 0)) / DAY);
  const lngHour = lon / 15;
  const t = n + (18 - lngHour) / 24;
  const m = 0.9856 * t - 3.289;
  const l = mod(m + 1.916 * Math.sin(rad(m)) + 0.02 * Math.sin(rad(2 * m)) + 282.634, 360);
  let ra = mod(deg(Math.atan(0.91764 * Math.tan(rad(l)))), 360);
  ra = (ra + Math.floor(l / 90) * 90 - Math.floor(ra / 90) * 90) / 15;
  const sinDec = 0.39782 * Math.sin(rad(l));
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(rad(90.833)) - sinDec * Math.sin(rad(lat))) / (cosDec * Math.cos(rad(lat)));
  if (cosH > 1 || cosH < -1) return null;
  const h = deg(Math.acos(cosH)) / 15;
  const localT = h + ra - 0.06571 * t - 6.622;
  // Sunset falls in the 12 hours after solar noon (12 - lngHour UTC); pick that turn of the clock.
  const noon = 12 - lngHour;
  const ut = noon + mod(localT - lngHour - noon, 24);
  return midnight + ut * 3_600_000;
}

export interface DuskWindow {
  /** UTC milliseconds. */
  sunset: number;
  opens: number;
  closes: number;
}

/** Today's dusk window, or null when there is no setting or no sunset today. */
export function duskWindow(setting: DuskSetting | null, now: Now, rules = progressRules): DuskWindow | null {
  if (!setting) return null;
  let sunset: number | null;
  if (setting.kind === 'time') sunset = localMidnight(now) + setting.minutes * MIN;
  else {
    const [y, m, d] = localDay(now).split('-').map(Number);
    sunset = sunsetUtc(y, m, d, setting.lat, setting.lon);
  }
  if (sunset === null) return null;
  const w = rules.dusk.windowMinutes * MIN;
  return { sunset, opens: sunset - w, closes: sunset + w };
}

export type DuskVerdict = 'kept' | 'already' | 'no-dusk' | 'outside' | 'not-lux' | 'fizzled';

/** Whether this cast keeps today's dusk ritual, and why not when it does not. */
export function judgeDusk(
  p: Progress,
  result: CastResult,
  setting: DuskSetting | null,
  now: Now,
  rules: ProgressRules = progressRules,
): DuskVerdict {
  if (p.dusk.lastDay === localDay(now)) return 'already';
  if (result.fizzled || !result.spell) return 'fizzled';
  if (result.spell.element !== rules.dusk.element) return 'not-lux';
  const w = duskWindow(setting, now, rules);
  if (!w) return 'no-dusk';
  if (now.ms < w.opens || now.ms > w.closes) return 'outside';
  return 'kept';
}

/** Record a kept dusk: XP once for the local day and one more dusk kept. */
export function keepDusk(p: Progress, now: Now, rules: ProgressRules = progressRules): Progress {
  const day = localDay(now);
  if (p.dusk.lastDay === day) return p;
  return { ...p, xp: p.xp + rules.dusk.xp, dusk: { lastDay: day, kept: p.dusk.kept + 1 } };
}
