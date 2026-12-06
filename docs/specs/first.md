# Project Merlin (Ember Archive): first spec

- **Status:** Approved (2026-12-06, Morgan on inbox round `spec-approval-first-1`; no defaults vetoed, D-008)

One page. Prototype mode has no spec after this one: later asks are split into slices in the ledger. Source: the vertical slice in `docs/CONCEPT.md` ("Scope and roadmap").

## Problem

In RPGs magic is a menu. Ember Archive bets that a spell you really cast, graded and taught back by a mentor, is more fun and makes the player genuinely better. Nothing proves yet that graded casting is fun.

## Goal

A touch-only vertical slice on a phone: the Prologue (3 scenes) ending in the Ash Wraith fight, cast by tracing runes, with a mentor who names one fault per cast.

In the slice:

- Runes Ignis, Aqua and Lux; forms Sphaera and Unda; power word Magna.
- Rune recogniser ($Q point cloud) plus a second pass that grades each stroke (shape, order, direction, duration).
- Grade bands: below 60 fizzles, 60-74 Weak, 75-89 Sound, 90+ Strong. Potency from the pitch's formula; mana from words only.
- Mentor v1: one fault per cast, with a replay that overlays the trace on the ideal.
- Mage sheet: Precision, a basic XP curve and mastery ranks.
- One daily ritual (Lux at dusk).
- Installable PWA, playable offline.

Out of the slice: voice, wand, Sanctum, perk trees, the AI narrator (scenes use authored text) and any hardware.

## What Morgan tries

- Install the app from a link on the phone and open the Prologue.
- Trace Ignis badly on purpose: the cast is recognised, graded down, and the mentor names the fault and shows the replay.
- Beat the Ash Wraith using its lore (affinities) and see casts get stronger as tracing improves.
- Check the mage sheet: Precision moves with the rolling average of rune grades.

## Success (from the pitch)

- The intended rune is picked in at least 95% of deliberate casts.
- Average rune grade rises by 10 points or more over the first week of daily play.
- The mentor's named fault matches Morgan's own judgement in most reviewed casts.

## Open before building

- UI framework and effects (canvas or WebGL): proposed in the build session, recorded in DECISIONS.
- Art direction for scenes (illustrated stills, animated vector, or text-forward): pitch open question.
- Hosting for the installable app (a first public deploy needs `security-check` and Morgan's approval).

## Approve or change

Morgan answers on a form: **Approve** (set Status to `Approved`, then build) or **Change** (with what to change).
