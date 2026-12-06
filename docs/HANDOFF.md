# Handoff

Updated: 2026-12-06 (P2.S4 smooth curves, icon, wobble grading). A fresh session must be able to continue from this file alone. Keep it to 60 lines; move finished entries to `docs/archive/handoff-YYYY-MM.md`.

## Phase

P0 Setup: the repo is bootstrapped on AI-Master-Instructions v9.2.0, mode Prototype (D-006). Bootstrap merged (PR 1). The one-page spec `docs/specs/first.md` (touch-only vertical slice) is Approved (D-008). P1.S1 app shell merged ([PR 4](https://github.com/DdraigFawr13/Project-Merlin/pull/4)); stack Svelte 5 + Vite accepted (D-009). P1.S2 casting engine merged (D-010). P1.S3 rune recogniser and grader merged ([PR 6](https://github.com/DdraigFawr13/Project-Merlin/pull/6), D-011). P1.S4 mentor with replay merged ([PR 7](https://github.com/DdraigFawr13/Project-Merlin/pull/7), D-012). P1.S5 Prologue and Ash Wraith merged ([PR 8](https://github.com/DdraigFawr13/Project-Merlin/pull/8), D-013). P1.S6 mage sheet, dusk ritual and first save merged ([PR 9](https://github.com/DdraigFawr13/Project-Merlin/pull/9), D-014): the vertical slice is built. P1.S7 applied Morgan's answers to both form rounds: D-010 to D-014 Accepted. Next: `security-check`, then Morgan's OK for the first deploy. Charter: `docs/CONCEPT.md` (Morgan's pitch, 2026-12-05).

## Plan map

Shown at the start of a session and when asking the owner to approve a PR or a merge (WS-08). One line per step, marked done ✔, now ▶ or later ○.

- ✔ P0.S1 Bootstrap ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1), merged): master rules, skills, hooks, starter docs, CONCEPT, CI drift check.
- ✔ P0.S2 First spec approved on the inbox, round `spec-approval-first-1` (D-008).
- ✔ P1 Vertical slice, built ask by ask, each a PR: ✔ S1 app shell and offline install · ✔ S2 casting engine and potency · ✔ S3 rune recogniser and grader · ✔ S4 mentor v1 with replay · ✔ S5 Prologue and Ash Wraith · ✔ S6 mage sheet and dusk ritual.
- ✔ P1.S7 Form answers applied (D-010 to D-014 Accepted, Maren warmer).
- ✔ First deploy approved (round `first-deploy-1`) and set up to GitHub Pages.
- ▶ Morgan plays the slice on the phone; tune D-011, D-013, D-014 on real play. ✔ P2.S1 stricter grading, stroke guides, Show rune toggle, app named Magus (D-015, D-016). ✔ P2.S2 rune circles (D-017). ✔ P2.S3 Starlit Vellum look and cleaner guides (D-018). ✔ P2.S4 smooth curves, new icon, wobble grading (D-019).
- ○ Later phases per CONCEPT "Scope and roadmap": voice, wand, Sanctum, perks, narrator, hardware last.

## Just done

- 2026-12-06 P3 spell grammar ideas (Proposed, nothing built): four models for how element, form and modifiers combine in the circle (A seal in order, B heart and vessel, C placed runes, D one grammar for rune, voice and wand), harsher grading and lost-point marks, with mock-ups, in `docs/ideas/spell-grammar.md`. Round `questions-spell-grammar-1` sent on the inbox (recommends B with D, grammar mistakes as faults, weakest rune counts more, marks on the ink). Build waits for Morgan's answers.
- 2026-12-06 P2.S4 from Morgan's second play: rune curves drawn smooth everywhere (`smoothPath`), app icon redrawn (gold ring and Ignis on night blue), grading kinder to careful hands (12% stretch forgiven) and stricter on bad drawings (shape 650 per unit) and wobbles (new `stroke-wobble` fault with Maren's line); runes rules version 4 (D-019). Screenshots and measure script in project files `p2s4/`.
- 2026-12-06 P2.S3 on Morgan's taste board `taste-board-1` (kept Starlit Vellum, Moonlit Chalk, Gilded Ember; cut Verdigris): Starlit Vellum built (night blue, starfield, gold magic, gold rings; tokens renamed by role), ringed Ignis emblem on the title, cleaner rune guides (thin lines, one mid arrow plus the end arrow, numbers just off the start), `docs/UI_STYLE.md` written (D-018). Morgan chose Starlit with gold rings to lead. Screenshots in project files `p2s3/`.
- 2026-12-06 P2.S2 rune circles on Morgan's round `questions-rune-circles-1` (all recommendations, no veto): ring drawn by the game, new arc-and-line glyphs (runes rules version 3), a ring per rune with the spell shown as one circle after the cast, ring lit, dim or cracked by band; reader needs a closer match when the stroke count is wrong, and re-centres before per-stroke shape (D-017).
- 2026-12-06 P2.S1 from Morgan's first play: grading stricter (D-015, runes rules version 2; careless built hand 68% → 18% Strong), every rune guide numbers its strokes, colours them in order and arrows the drawing direction (`src/mentor/guide.ts`, `src/ui/RuneGuide.svelte`, also on the replay), Prologue "Show rune" switch lays a known rune under the pad. App renamed Magus (D-016); Book I stays The Ember Archive.
- 2026-12-06 First deploy approved by Morgan (round `first-deploy-1`, F2 Accepted); record Approved. `.github/workflows/deploy-pages.yml` deploys `main` to https://ddraigfawr13.github.io/Project-Merlin/ with `version.txt` = commit; `.ai-master.json` `deploys: true`. Checked under the Pages sub-path locally: service worker scope right, no CSP errors.
- 2026-12-06 P1.S7 security check: record `docs/security/first-deploy.md` (Pending). Scans clean, `/security-review` no findings; F1 no CSP (medium) fixed with `tests/csp.test.ts` and a smoke check for CSP violations; F2 headers on GitHub Pages (low, proposed Accept). Round `first-deploy-1` sent on the inbox; host proposed: GitHub Pages from `main`.
- 2026-12-06 P1.S7 form answers applied: rounds `questions-casting-tuning-1` and `questions-slice-text-1` closed, no default vetoed. D-010 to D-014 Accepted. Maren's lines in `src/data/mentor.json` gain a little warmth (Morgan's note). Unreadable runes keep the free retrace. Morgan's notes for later in D-011: runes inspired by Witch Hat Atelier's rune circles (own designs), and unreadable runes fizzle and cost mana on higher-stakes quests without the mentor.

## Next

1. Morgan installs the slice from https://ddraigfawr13.github.io/Project-Merlin/ and plays it; record findings. Then tune D-011, D-013, D-014 and D-019 (wobble and shape numbers) on real play; built traces are not evidence (VER-07).
2. Plan the next phase from CONCEPT "Scope and roadmap" with `planning-interview` once the slice has been played; include D-011's Later notes (rune art direction, unreadable-rune stakes).

## Pages

- Live app (GitHub Pages, from `main`): https://ddraigfawr13.github.io/Project-Merlin/ (deployed commit in `/version.txt`).
- Ledger (progress page, `ledger` skill; source `docs/ledger.html`): https://claude.ai/artifact/Xu5KxvBmNR2UfMMoixUsdw, republish to the same link after each update.
- Form inbox: https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG (rounds: `spec-approval-first-1`, closed; `questions-casting-tuning-1`, closed; `questions-slice-text-1`, closed; `first-deploy-1`, closed; `questions-rune-circles-1`, closed; `taste-board-1`, closed; `questions-spell-grammar-1`, open).

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward (pitch open question).
- Narrator on a hosted model (needs a small server for the key) or on-device (pitch open question; not needed for the slice).
- Book I length: 5 or 6 chapters (pitch open question).

## Decisions since the last plan update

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
- 2026-12-06 D-006 mode Prototype (Morgan); D-007 layers core, node-web, game (assumed); D-008 first spec approved; D-009 Svelte 5 + Vite + vite-plugin-pwa (Morgan).
