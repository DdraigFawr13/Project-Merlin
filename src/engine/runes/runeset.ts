// Loads and checks the rune data (GAME-04: runes are JSON data, not code).
import type { ComposeConfig, GradingConfig, Point, RecogniseConfig, RuneSet, RuneTemplate } from './types.ts';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function num(o: Obj, key: string, where: string): number {
  const v = o[key];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
    throw new Error(`runes: ${where} needs a non-negative number "${key}"`);
  }
  return v;
}

function point(v: unknown, where: string): Point {
  if (!Array.isArray(v) || v.length !== 2 || !v.every((c) => typeof c === 'number' && Number.isFinite(c))) {
    throw new Error(`runes: ${where} has a point that is not [x, y]`);
  }
  return { x: v[0], y: v[1] };
}

function template(v: unknown, i: number): RuneTemplate {
  if (!isObj(v)) throw new Error(`runes: rune ${i} is not an object`);
  const { word, name, strokes, durationMs, hint, slant, closed } = v;
  if (typeof word !== 'string' || word === '') throw new Error(`runes: rune ${i} needs a word`);
  const where = `rune "${word}"`;
  if (typeof name !== 'string' || name === '') throw new Error(`runes: ${where} needs a name`);
  if (typeof hint !== 'string') throw new Error(`runes: ${where} needs a hint`);
  if (!Array.isArray(strokes) || strokes.length === 0) throw new Error(`runes: ${where} needs strokes`);
  const parsed = strokes.map((s: unknown) => {
    if (!Array.isArray(s) || s.length < 2)
      throw new Error(`runes: ${where} has a stroke with under 2 points`);
    return s.map((p: unknown) => point(p, where));
  });
  if (
    !Array.isArray(durationMs) ||
    durationMs.length !== 2 ||
    !durationMs.every((d) => typeof d === 'number' && d > 0) ||
    durationMs[0] >= durationMs[1]
  ) {
    throw new Error(`runes: ${where} needs durationMs [min, max] with 0 < min < max`);
  }
  if (slant !== undefined && typeof slant !== 'boolean')
    throw new Error(`runes: ${where} slant must be true or false`);
  const t: RuneTemplate = { word, name, hint, strokes: parsed, durationMs: [durationMs[0], durationMs[1]] };
  if (slant === false) t.slant = false;
  if (closed !== undefined && typeof closed !== 'boolean')
    throw new Error(`runes: ${where} closed must be true or false`);
  if (closed === true) t.closed = true;
  return t;
}

export function parseRuneSet(raw: unknown): RuneSet {
  if (!isObj(raw)) throw new Error('runes: not an object');
  if (!Number.isInteger(raw.rulesVersion)) throw new Error('runes: rulesVersion must be an integer');
  const r = raw.recognise;
  const g = raw.grading;
  if (!isObj(r) || !isObj(g)) throw new Error('runes: needs recognise and grading settings');
  const recognise: RecogniseConfig = {
    points: num(r, 'points', 'recognise'),
    maxDistance: num(r, 'maxDistance', 'recognise'),
    maxDistanceWrongCount: num(r, 'maxDistanceWrongCount', 'recognise'),
    minSizePx: num(r, 'minSizePx', 'recognise'),
  };
  if (!Number.isInteger(recognise.points) || recognise.points < 8) {
    throw new Error('runes: recognise.points must be a whole number of at least 8');
  }
  const keys = [
    'strokePoints',
    'strokeCount',
    'order',
    'direction',
    'shapeTolerance',
    'shapePerUnit',
    'shapeMaxPerStroke',
    'proportionTolerance',
    'wobbleTolerance',
    'wobblePerUnit',
    'wobbleMaxPerStroke',
    'slantTolerance',
    'slantPerDegree',
    'slantMax',
    'durationMax',
    'vesselGapTolerance',
    'vesselGapPerUnit',
    'vesselGapMax',
  ] as const;
  const grading = Object.fromEntries(keys.map((k) => [k, num(g, k, 'grading')])) as unknown as GradingConfig;
  const c = raw.compose;
  if (!isObj(c)) throw new Error('runes: needs compose settings');
  const compose: ComposeConfig = {
    heartFreeOffset: num(c, 'heartFreeOffset', 'compose'),
    heartPerUnit: num(c, 'heartPerUnit', 'compose'),
    heartMax: num(c, 'heartMax', 'compose'),
  };
  if (!Array.isArray(raw.runes)) throw new Error('runes: runes must be an array');
  const runes = raw.runes.map(template);
  const seen = new Set<string>();
  for (const t of runes) {
    if (seen.has(t.word)) throw new Error(`runes: rune "${t.word}" is listed twice`);
    seen.add(t.word);
  }
  return { rulesVersion: raw.rulesVersion as number, recognise, grading, compose, runes };
}
