// Pick and fill Maren's one line for a cast. Pure and deterministic: the same input always gives
// the same line, so the same mistake always gets the same words (AGENTS.md "Project rules").
import type { MentorData, MentorInput, MentorLine } from './types.ts';

const seconds = (ms: number) => String(Math.round(ms / 100) / 10);

function fill(text: string, vars: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all);
}

/** Choose the line key. Unreadable and misread come before faults: they are what the player must fix first. */
export function lineKey(input: MentorInput, data: MentorData): string {
  const { template, fault, intended } = input;
  if (!template) return 'unreadable';
  if (intended && intended.word !== template.word) return 'misread';
  if (input.fizzleReason === 'grammar' || input.fizzleReason === 'unknown-word') return input.fizzleReason;
  if (!fault) return 'clean';
  if (fault.code === 'stroke-shape' && fault.segment === undefined) return 'stroke-shape-whole';
  return fault.code in data.lines ? fault.code : 'unknown';
}

export function say(input: MentorInput, data: MentorData): MentorLine {
  const key = lineKey(input, data);
  const t = input.template;
  const seg = input.fault?.segment;
  const vars: Record<string, string> = {
    drawn: String(input.drawnStrokes),
  };
  if (t) {
    vars.rune = t.name;
    vars.expected = String(t.strokes.length);
    vars.min = seconds(t.durationMs[0]);
    vars.max = seconds(t.durationMs[1]);
    vars.hint = t.hint;
  }
  if (input.intended) vars.intended = input.intended.name;
  if (input.fault) vars.cost = String(input.fault.cost);
  if (seg !== undefined) vars.stroke = data.ordinals[seg] ?? `#${seg + 1}`;
  return { key, text: fill(data.lines[key], vars) };
}

/** Check mentor data at load: every line needed is present and non-empty. */
export function parseMentorData(raw: unknown): MentorData {
  const d = raw as Partial<MentorData>;
  if (!d || !Array.isArray(d.ordinals) || typeof d.lines !== 'object' || d.lines === null) {
    throw new Error('mentor: data needs ordinals and lines');
  }
  for (const k of [
    'clean',
    'unreadable',
    'misread',
    'stroke-shape-whole',
    'unknown',
    'grammar',
    'unknown-word',
  ]) {
    if (typeof d.lines[k] !== 'string' || d.lines[k] === '') throw new Error(`mentor: missing line "${k}"`);
  }
  const names = d.names ?? {};
  if (typeof names !== 'object' || Object.values(names).some((v) => typeof v !== 'string' || v === ''))
    throw new Error('mentor: names must be non-empty text');
  return { ordinals: d.ordinals, lines: d.lines, names };
}

/** The short label for a fault in the points list; an unnamed code shows as itself. */
export function faultName(code: string, data: MentorData): string {
  return data.names[code] ?? code;
}
