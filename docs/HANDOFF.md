# Handoff

Updated: 2026-12-07 (P6.S5 Terra and Umbra; D-025). A fresh session must be able to continue from this file alone. Keep it to 60 lines; move finished entries to `docs/archive/handoff-YYYY-MM.md`.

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
- ▶ P4 casting samples (Morgan's ask): ✔ S1 voice casting sample, Practice only (D-022) · ✔ S3 voice over time: live trace, taught overlay, syllable scores · ✔ S2 wand casting sample, Practice only ([PR 21](https://github.com/DdraigFawr13/Project-Merlin/pull/21), D-021), fixed in PR 24 and reworked as a 30 cm wand's tip in PR 26.
- ▶ P5 polish and depth (Morgan's ask, D-023): ✔ S1 round `questions-polish-depth-1` and small fixes ([PR 28](https://github.com/DdraigFawr13/Project-Merlin/pull/28)) · ✔ S2 title hub, Training yard, shared header, transitions, settings ([PR 29](https://github.com/DdraigFawr13/Project-Merlin/pull/29)) · ✔ S3 cast moment, sound, vibration ([PR 30](https://github.com/DdraigFawr13/Project-Merlin/pull/30)) · ○ S3b Maren's welcome (text with Morgan).
- ▶ P6 the tower (D-024, plan `docs/specs/tower.md`): ✔ S1 tower screen, Library and spell book ([PR 31](https://github.com/DdraigFawr13/Project-Merlin/pull/31)) · ✔ S2 Ventus taught in the Library ([PR 32](https://github.com/DdraigFawr13/Project-Merlin/pull/32)) · ✔ S3 daily chores and ember dust ([PR 33](https://github.com/DdraigFawr13/Project-Merlin/pull/33)) · ✔ S5 Terra and Umbra (D-025, Morgan's ask) · ○ S4 creature chores · ○ later rooms, fusions, equipment, town errands, Prologue rewrite.
- ○ Later phases per CONCEPT "Scope and roadmap": voice, wand, Sanctum, perks, narrator, hardware last.

## Just done

- 2026-12-07 P6.S5 Terra and Umbra (D-025, Morgan's ask in the thread): two element runes (mountain on its ground; Umbra a sunset, Lux reversed (Morgan's pick over the crescent and a spiral), options `p6/umbra-options.png`; our designs), 2 mana each, taught in the Library like Ventus and hidden until learned; four chores use them. Recognition test still passes at 95%+. Screenshots `p6/terra-lesson.png`, `p6/umbra-lesson.png`.
- 2026-12-07 P6.S3 daily chores (D-024): `src/game/chores.ts` rolls three chores a day from the local day (`src/game/seed.ts`, FNV-1a + mulberry32, GAME-01); a chore asks for an element, a vessel or both and pays 2/4/6 ember dust by band (proposed), once a day; Ventus chores wait until it is learned; chore casts count as measured casts on the sheet. Eight chores in `tower.json`, text draft. Screenshots in project files `p6/chore-done.png`, `p6/tower-chores.png`.
- 2026-12-07 P6.S2 Ventus (D-024): a new element rune (two gusts, our design) and word (2 mana, proposed); `tower.json` lessons teach a word in a room (three traces at Sound or better, 20 XP); a lesson's word is hidden in the Training yard, spell book and mage sheet until learned (`tower.learned`, read as empty from P6.S1 saves). Maren's lesson lines are draft. Screenshots in project files `p6/ventus-*.png`.
- 2026-12-07 P6.S1 the tower (D-024, round `questions-tower-1` answered): title entry The tower; the Archive drawn in code with a window per room, lit once rebuilt (placeholder art); rooms in story order with ember dust costs (`src/data/tower.json`); Prologue quest steps pay dust once (30 in all); the Library opens the spell book (words with rune, meaning and mana, spells with rank; `src/data/spellbook.json`). Save version 2 adds `tower`, with dust paid back for quests already done. Room and book text is draft for Morgan. Screenshots in project files `p6/`.

## Next

1. Build P6.S4 creature chores (needs a small creature drafted for Morgan), then later rooms (`docs/specs/tower.md`). Morgan reviews the draft room, spell book and welcome text; P5.S3b builds the welcome once approved.
2. Morgan swings Practice wand (as a 30 cm wand's tip) and speaks in Practice voice on the phone (both rounds answered); tune D-021 and D-022 numbers on that (built swings and voices are not evidence).
3. Morgan installs the slice from https://ddraigfawr13.github.io/Project-Merlin/ and plays it; record findings. Then tune D-011, D-013, D-014 and D-019 (wobble and shape numbers) on real play; built traces are not evidence (VER-07).
4. Morgan plays heart and vessel (D-020, built in P3.S1 to S3) on the phone; tune its numbers, the Unda and Murus glyphs and Maren's new lines on those findings. Murus is not taught in the Prologue yet and has no ward effect: decide with Morgan when its use is planned.
5. Plan the next phase from CONCEPT "Scope and roadmap" with `planning-interview` once the slice has been played; include D-011's Later notes (rune art direction, unreadable-rune stakes).

## Pages

- Live app (GitHub Pages, from `main`): https://ddraigfawr13.github.io/Project-Merlin/ (deployed commit in `/version.txt`).
- Ledger (progress page, `ledger` skill; source `docs/ledger.html`): https://claude.ai/artifact/Xu5KxvBmNR2UfMMoixUsdw, republish to the same link after each update.
- Form inbox: https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG (rounds: `spec-approval-first-1`, closed; `questions-casting-tuning-1`, closed; `questions-slice-text-1`, closed; `first-deploy-1`, closed; `questions-rune-circles-1`, closed; `taste-board-1`, closed; `questions-spell-grammar-1`, closed; `questions-wand-1`, closed; `questions-voice-1`, closed; `questions-polish-depth-1`, closed; `questions-tower-1`, open).

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward (pitch open question).
- Narrator on a hosted model (needs a small server for the key) or on-device (pitch open question; not needed for the slice).
- Book I length: 5 or 6 chapters (pitch open question).

## Decisions since the last plan update

- 2026-12-07 D-025 Terra (earth) and Umbra (dark) join the core elements, taught in the Library (Morgan's ask).
- 2026-12-07 D-024 the Archive is your tower to rebuild: rooms for ember dust, Library with spell book and Ventus, daily chores (mostly casting, some creatures, later town errands), gear never changes grade, drawn placeholder pictures.
- 2026-12-07 D-023 polish pass before depth (Morgan's round `questions-polish-depth-1`): hub title, Training yard, shared header, transitions, cast moment, synthesised sound, settings; scenes text first plus a scene picture; any casting method in scenes. Depth pick (the tower) goes to `questions-tower-1`.
- 2026-12-07 D-021 wand casting sample accepted for direction on round `questions-wand-1` (seven motions, hold to swing, strictness as proposed); numbers Proposed.
- 2026-12-07 D-022 voice casting sample accepted for direction on round `questions-voice-1` (own voice prints, two takes, tap and stop on a pause); numbers Proposed.
- 2026-12-07 D-021 wand casting sample: seven motions, DTW reader, Practice only (Proposed).
- 2026-12-06 D-020 spell grammar: heart and vessel, one grammar for every method, harsher grading, marks on the ink (Morgan's round).
