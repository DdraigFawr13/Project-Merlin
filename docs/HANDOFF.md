# Handoff

Updated: 2026-12-07 (P4.S2 wand casting sample). A fresh session must be able to continue from this file alone. Keep it to 60 lines; move finished entries to `docs/archive/handoff-YYYY-MM.md`.

## Phase

P0 Setup: the repo is bootstrapped on AI-Master-Instructions v9.2.0, mode Prototype (D-006). Bootstrap merged (PR 1). The one-page spec `docs/specs/first.md` (touch-only vertical slice) is Approved (D-008). P1.S1 app shell merged ([PR 4](https://github.com/DdraigFawr13/Project-Merlin/pull/4)); stack Svelte 5 + Vite accepted (D-009). P1.S2 casting engine merged (D-010). P1.S3 rune recogniser and grader merged ([PR 6](https://github.com/DdraigFawr13/Project-Merlin/pull/6), D-011). P1.S4 mentor with replay merged ([PR 7](https://github.com/DdraigFawr13/Project-Merlin/pull/7), D-012). P1.S5 Prologue and Ash Wraith merged ([PR 8](https://github.com/DdraigFawr13/Project-Merlin/pull/8), D-013). P1.S6 mage sheet, dusk ritual and first save merged ([PR 9](https://github.com/DdraigFawr13/Project-Merlin/pull/9), D-014): the vertical slice is built. P1.S7 applied Morgan's answers to both form rounds: D-010 to D-014 Accepted. Next: `security-check`, then Morgan's OK for the first deploy. Charter: `docs/CONCEPT.md` (Morgan's pitch, 2026-12-05).

## Plan map

Shown at the start of a session and when asking the owner to approve a PR or a merge (WS-08). One line per step, marked done ✔, now ▶ or later ○.

- ✔ P0.S1 Bootstrap ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1), merged): master rules, skills, hooks, starter docs, CONCEPT, CI drift check.
- ✔ P0.S2 First spec approved on the inbox, round `spec-approval-first-1` (D-008).
- ✔ P1 Vertical slice, built ask by ask, each a PR: ✔ S1 app shell and offline install · ✔ S2 casting engine and potency · ✔ S3 rune recogniser and grader · ✔ S4 mentor v1 with replay · ✔ S5 Prologue and Ash Wraith · ✔ S6 mage sheet and dusk ritual.
- ✔ P1.S7 Form answers applied (D-010 to D-014 Accepted, Maren warmer).
- ✔ First deploy approved (round `first-deploy-1`) and set up to GitHub Pages.
- ▶ Morgan plays the slice on the phone; tune D-011, D-013, D-014 on real play. ✔ P2.S1 stricter grading, stroke guides, Show rune toggle, app named Magus (D-015, D-016). ✔ P2.S2 rune circles (D-017). ✔ P2.S3 Starlit Vellum look and cleaner guides (D-018). ✔ P2.S4 smooth curves, new icon, wobble grading (D-019). ✔ P2.S5 every rune guide animated.
- ✔ P3 heart and vessel (D-020): ✔ S1 harsher grading and lost-point marks ([PR 18](https://github.com/DdraigFawr13/Project-Merlin/pull/18)) · ✔ S2 heart-and-vessel casting ([PR 19](https://github.com/DdraigFawr13/Project-Merlin/pull/19)) · ✔ S3 grammar faults and Maren's lines.
- ▶ P4 casting samples (Morgan's ask): S1 voice (own thread) · ✔ S2 wand casting sample, Practice only ([PR 21](https://github.com/DdraigFawr13/Project-Merlin/pull/21), D-021).
- ○ Later phases per CONCEPT "Scope and roadmap": voice, wand, Sanctum, perks, narrator, hardware last.

## Just done

- 2026-12-07 P4.S2 wand casting sample ([PR 21](https://github.com/DdraigFawr13/Project-Merlin/pull/21), D-021, Proposed): Practice wand on the title screen. Ready wand asks for motion (iOS), hold to swing, the trail is drawn over the ideal motion with the lost third marked, Maren names one fault, and swings cast through `resolveCast` as one spell. Seven one-stroke motions in `src/data/wand.json`, DTW reader in `src/engine/wand/`, Maren's wand lines in `src/data/mentor-wand.json`. Drag fallback without a gyroscope. Taste calls on round `questions-wand-1` (open). Screenshots in project files `p4s2/`.
- 2026-12-07 P3.S3 (D-020): parts out of order cost 20 and still cast (`spell-order`), a heart off the vessel's centre costs up to 10, a closed vessel (Sphaera, Murus) left open costs up to 15 with the gap no longer also charged as shape; Maren's lines and names for each. P3 is built; numbers Proposed until Morgan plays it. Screenshot in project files `p3s3/`.
- 2026-12-07 P3.S2 (D-020): staged cast pad (heart small in the middle, vessel around it, marks shrink into notches), new Unda arc and Murus diamond vessels, spell circle drawn from the player's own ink; Murus in the lexicon and Practice, not taught in the Prologue. Screenshots in project files `p3s2/`.
- 2026-12-07 P3.S1 (D-020): a spell's grade is half the mean and half the weakest rune, and Strong needs every rune at 90 or more (grade stops at 89); lost points marked on the player's own ink after the replay, tap a badge for Maren's line; "Points lost" list per rune. Numbers Proposed, tune on Morgan's play.
- 2026-12-06 P3 spell grammar ideas (Proposed, nothing built): four models for how element, form and modifiers combine in the circle (A seal in order, B heart and vessel, C placed runes, D one grammar for rune, voice and wand), harsher grading and lost-point marks, with mock-ups, in `docs/ideas/spell-grammar.md`. Morgan picked every recommendation on round `questions-spell-grammar-1` (D-020): B heart and vessel, one grammar for every method, grammar mistakes as faults, weakest rune counts half, marks on the ink.
- 2026-12-06 P2.S5 from Morgan's play ("I want that for all of them"): only the first rune shown drew itself, because the guide restarted only on its replay counter; now every rune's guide draws itself when picked (Practice and Prologue Show rune), and the replay's ideal draws itself stroke by stroke before the trace plays (D-015 note). Smoke test checks every rune and the replay. Screenshots in project files `p2s5/`.

## Next

1. Morgan swings Practice wand on the phone and answers round `questions-wand-1`; tune D-021's motions and numbers on that (built swings are not evidence).
2. Morgan installs the slice from https://ddraigfawr13.github.io/Project-Merlin/ and plays it; record findings. Then tune D-011, D-013, D-014 and D-019 (wobble and shape numbers) on real play; built traces are not evidence (VER-07).
3. Morgan plays heart and vessel (D-020, built in P3.S1 to S3) on the phone; tune its numbers, the Unda and Murus glyphs and Maren's new lines on those findings. Murus is not taught in the Prologue yet and has no ward effect: decide with Morgan when its use is planned.
4. Plan the next phase from CONCEPT "Scope and roadmap" with `planning-interview` once the slice has been played; include D-011's Later notes (rune art direction, unreadable-rune stakes).

## Pages

- Live app (GitHub Pages, from `main`): https://ddraigfawr13.github.io/Project-Merlin/ (deployed commit in `/version.txt`).
- Ledger (progress page, `ledger` skill; source `docs/ledger.html`): https://claude.ai/artifact/Xu5KxvBmNR2UfMMoixUsdw, republish to the same link after each update.
- Form inbox: https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG (rounds: `spec-approval-first-1`, closed; `questions-casting-tuning-1`, closed; `questions-slice-text-1`, closed; `first-deploy-1`, closed; `questions-rune-circles-1`, closed; `taste-board-1`, closed; `questions-spell-grammar-1`, closed; `questions-wand-1`, open).

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward (pitch open question).
- Narrator on a hosted model (needs a small server for the key) or on-device (pitch open question; not needed for the slice).
- Book I length: 5 or 6 chapters (pitch open question).

## Decisions since the last plan update

- 2026-12-07 D-021 wand casting sample: seven motions, DTW reader, Practice only (Proposed).
- 2026-12-06 D-020 spell grammar: heart and vessel, one grammar for every method, harsher grading, marks on the ink (Morgan's round).
- 2026-12-06 D-018 Starlit Vellum look and cleaner rune guides (Morgan's taste board).
- 2026-12-06 D-017 rune circles (Morgan's round): ring per rune, new glyphs, spell circle after the cast.
- 2026-12-06 D-015 stricter grading, stroke guides, Show rune toggle (Morgan's play feedback); D-016 app named Magus.
- 2026-12-06 D-010 to D-014 Accepted on Morgan's form answers; Maren warmer; rune shapes for play-testing only.
- 2026-12-06 D-014 mage sheet, dusk ritual and first save (method accepted; numbers, text and location Proposed).
- 2026-12-06 D-013 Prologue, fight and partly known words (method accepted; text and numbers Proposed).
- 2026-12-06 D-012 mentor v1 method (accepted); line wording (Proposed).
- 2026-12-05 D-001 to D-005 from the pitch: PWA first, Latin spell words, four classes, authored beats plus narrator, no hardware at launch.
- 2026-12-06 D-011 rune recogniser method (accepted); shapes, thresholds and costs (Proposed).
- 2026-12-06 D-010 casting engine interface (accepted) and tuning numbers (Proposed).
