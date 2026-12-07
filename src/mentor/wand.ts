// Maren's one line for a wand swing or a wand spell (P4.S2 sample). Pure and deterministic like
// say(): the same swing always gets the same words. Describes results only (GAME-03).
import wandMentorData from '../data/mentor-wand.json';
import type { Fault, FizzleReason } from '../engine/casting/types.ts';
import type { Gesture } from '../engine/wand/types.ts';
import type { MentorLine } from './types.ts';

export interface WandMentorData {
  phases: readonly string[];
  lines: Readonly<Record<string, string>>;
  names: Readonly<Record<string, string>>;
}

export interface WandMentorInput {
  /** The gesture the fault is about, or null when the swing was unreadable. */
  gesture: Gesture | null;
  fault: Fault | null;
  /** True when the swing was too small to read at all. */
  tiny?: boolean;
  fizzleReason?: FizzleReason | null;
  /** The spell's name, when the line is about a whole spell. */
  spell?: string;
}

const NEEDED = ['clean', 'spell-clean', 'unreadable', 'tiny', 'grammar', 'unknown-word', 'unknown'];

export function parseWandMentor(raw: unknown): WandMentorData {
  const d = raw as Partial<WandMentorData>;
  if (!d || !Array.isArray(d.phases) || typeof d.lines !== 'object' || d.lines === null)
    throw new Error('mentor-wand: data needs phases and lines');
  for (const k of NEEDED)
    if (typeof d.lines[k] !== 'string' || d.lines[k] === '')
      throw new Error(`mentor-wand: missing line "${k}"`);
  return { phases: d.phases, lines: d.lines, names: d.names ?? {} };
}

export const wandMentor = parseWandMentor(wandMentorData);

const seconds = (ms: number) => String(Math.round(ms / 100) / 10);

export function sayWand(input: WandMentorInput, data: WandMentorData = wandMentor): MentorLine {
  const { gesture: g, fault } = input;
  let key: string;
  if (input.tiny) key = 'tiny';
  else if (!g) key = 'unreadable';
  else if (input.fizzleReason === 'grammar' || input.fizzleReason === 'unknown-word')
    key = input.fizzleReason;
  else if (!fault) key = input.spell ? 'spell-clean' : 'clean';
  else key = fault.code in data.lines ? fault.code : 'unknown';
  const vars: Record<string, string> = {};
  if (input.spell) vars.spell = input.spell;
  if (g) {
    vars.motion = g.motion;
    vars.word = g.word.charAt(0).toUpperCase() + g.word.slice(1);
    vars.min = seconds(g.durationMs[0]);
    vars.max = seconds(g.durationMs[1]);
  }
  if (fault) {
    vars.cost = String(fault.cost);
    if (fault.segment !== undefined) vars.phase = data.phases[fault.segment] ?? 'middle';
  }
  return { key, text: data.lines[key].replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all) };
}

/** Short label for a fault in the wand points list. */
export function wandFaultName(code: string, data: WandMentorData = wandMentor): string {
  return data.names[code] ?? code;
}
