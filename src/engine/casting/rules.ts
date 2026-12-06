// The pitch's grading and potency rules (docs/CONCEPT.md "Casting and grading", "Spell grammar").
import type { Band } from './types.ts';

export const FIZZLE_BELOW = 60;
export const WEAK_FROM = 60;
export const SOUND_FROM = 75;
export const STRONG_FROM = 90;

/** Q(g) runs linearly from Q_LOW at a grade of 60 to Q_HIGH at 89. */
const Q_LOW = 0.6;
const Q_HIGH = 1.0;
const Q_HIGH_AT = 89;
export const Q_CRITICAL = 1.25;

/** Unknown words fizzle and cost half their mana. */
export const UNKNOWN_WORD_MANA_FACTOR = 0.5;

export function band(grade: number): Band {
  if (grade >= STRONG_FROM) return 'strong';
  if (grade >= SOUND_FROM) return 'sound';
  if (grade >= WEAK_FROM) return 'weak';
  return 'fizzle';
}

/** Q(g): 0 below 60, 0.6 to 1.0 from 60 to 89, 1.25 (critical) at 90 or above. Grade is a whole number. */
export function quality(grade: number): number {
  if (grade < FIZZLE_BELOW) return 0;
  if (grade >= STRONG_FROM) return Q_CRITICAL;
  return Q_LOW + ((Q_HIGH - Q_LOW) * (grade - FIZZLE_BELOW)) / (Q_HIGH_AT - FIZZLE_BELOW);
}

export interface PotencyTerms {
  base: number;
  power: number;
  grade: number;
  perks: number;
  affinity: number;
}

/** P = B_form × M_power × Q(g) × (1 + Σ perks) × A_target. */
export function potency(t: PotencyTerms): number {
  return t.base * t.power * quality(t.grade) * (1 + t.perks) * t.affinity;
}
