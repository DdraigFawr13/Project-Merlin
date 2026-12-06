# Handoff

Updated: 2026-12-06 (P2.S1 stricter grading, rune guides, app named Magus). A fresh session must be able to continue from this file alone. Keep it to 60 lines; move finished entries to `docs/archive/handoff-YYYY-MM.md`.

## Phase

P0 Setup: the repo is bootstrapped on AI-Master-Instructions v9.2.0, mode Prototype (D-006). Bootstrap merged (PR 1). The one-page spec `docs/specs/first.md` (touch-only vertical slice) is Approved (D-008). P1.S1 app shell merged ([PR 4](https://github.com/DdraigFawr13/Project-Merlin/pull/4)); stack Svelte 5 + Vite accepted (D-009). P1.S2 casting engine merged (D-010). P1.S3 rune recogniser and grader merged ([PR 6](https://github.com/DdraigFawr13/Project-Merlin/pull/6), D-011). P1.S4 mentor with replay merged ([PR 7](https://github.com/DdraigFawr13/Project-Merlin/pull/7), D-012). P1.S5 Prologue and Ash Wraith merged ([PR 8](https://github.com/DdraigFawr13/Project-Merlin/pull/8), D-013). P1.S6 mage sheet, dusk ritual and first save merged ([PR 9](https://github.com/DdraigFawr13/Project-Merlin/pull/9), D-014): the vertical slice is built. P1.S7 applied Morgan's answers to both form rounds: D-010 to D-014 Accepted. Next: `security-check`, then Morgan's OK for the first deploy. Charter: `docs/CONCEPT.md` (Morgan's pitch, 2026-12-05).

## Plan map

Shown at the start of a session and when asking the owner to approve a PR or a merge (WS-08). One line per step, marked done ✔, now ▶ or later ○.

- ✔ P0.S1 Bootstrap ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1), merged): master rules, skills, hooks, starter docs, CONCEPT, CI drift check.
- ✔ P0.S2 First spec approved on the inbox, round `spec-approval-first-1` (D-008).
- ✔ P1 Vertical slice, built ask by ask, each a PR: ✔ S1 app shell and offline install · ✔ S2 casting engine and potency · ✔ S3 rune recogniser and grader · ✔ S4 mentor v1 with replay · ✔ S5 Prologue and Ash Wraith · ✔ S6 mage sheet and dusk ritual.
- ✔ P1.S7 Form answers applied (D-010 to D-014 Accepted, Maren warmer).
- ✔ First deploy approved (round `first-deploy-1`) and set up to GitHub Pages.
- ▶ Morgan plays the slice on the phone; tune D-011, D-013, D-014 on real play. ▶ P2.S1 stricter grading, stroke guides, Show rune toggle, app named Magus (D-015, D-016). ○ P2.S2 rune circles inspired by Witch Hat Atelier, own designs, kept simple to trace (Morgan, D-011 Later).
- ○ Later phases per CONCEPT "Scope and roadmap": voice, wand, Sanctum, perks, narrator, hardware last.

## Just done

- 2026-12-06 P2.S1 from Morgan's first play: grading stricter (D-015, runes rules version 2; careless built hand 68% → 18% Strong), every rune guide numbers its strokes, colours them in order and arrows the drawing direction (`src/mentor/guide.ts`, `src/ui/RuneGuide.svelte`, also on the replay), Prologue "Show rune" switch lays a known rune under the pad. App renamed Magus (D-016); Book I stays The Ember Archive.
- 2026-12-06 First deploy approved by Morgan (round `first-deploy-1`, F2 Accepted); record Approved. `.github/workflows/deploy-pages.yml` deploys `main` to https://ddraigfawr13.github.io/Project-Merlin/ with `version.txt` = commit; `.ai-master.json` `deploys: true`. Checked under the Pages sub-path locally: service worker scope right, no CSP errors.
- 2026-12-06 P1.S7 security check: record `docs/security/first-deploy.md` (Pending). Scans clean, `/security-review` no findings; F1 no CSP (medium) fixed with `tests/csp.test.ts` and a smoke check for CSP violations; F2 headers on GitHub Pages (low, proposed Accept). Round `first-deploy-1` sent on the inbox; host proposed: GitHub Pages from `main`.
- 2026-12-06 P1.S7 form answers applied: rounds `questions-casting-tuning-1` and `questions-slice-text-1` closed, no default vetoed. D-010 to D-014 Accepted. Maren's lines in `src/data/mentor.json` gain a little warmth (Morgan's note). Unreadable runes keep the free retrace. Morgan's notes for later in D-011: runes inspired by Witch Hat Atelier's rune circles (own designs), and unreadable runes fizzle and cost mana on higher-stakes quests without the mentor.
- 2026-12-06 P1.S6 mage sheet and dusk ritual merged ([PR 9](https://github.com/DdraigFawr13/Project-Merlin/pull/9)): `src/game/progress.ts` + `src/data/progress.json` (Precision over the last 20 rune grades, XP by band and quest, level curve 50 x L, mastery ranks per spell with a potency bonus), `src/game/dusk.ts` (on-device sunset or a set time, Lux within 15 min, once a local day), `src/game/save.ts` (first versioned save, upgrade chain, unreadable save set aside, never overwritten), `src/ui/MageSheet.svelte` on the title menu. Practice and Prologue casts feed the sheet. All numbers Proposed (D-014). Screenshots in project files `p1s6/`.
- 2026-12-06 P1.S5 Prologue and Ash Wraith merged ([PR 8](https://github.com/DdraigFawr13/Project-Merlin/pull/8)): `src/data/prologue.json` + `src/game/prologue.ts` (3 text-forward scenes, rune-by-rune spells, turn-based fight with lore affinities and telegraphed moves), `src/ui/Prologue.svelte` and `CastPad.svelte`, partly known words cast at a reduced grade (`partly-known` fault, 15 points; words rules version 2), Maren's grammar, unknown-word and partly-known lines. All numbers and wording Proposed (D-013). No save yet. Screenshots in project files `p1s5/`.
- 2026-12-06 P1.S4 mentor v1 with replay merged ([PR 7](https://github.com/DdraigFawr13/Project-Merlin/pull/7)): `src/mentor` (`say`, `buildReplay`), Maren's lines in `src/data/mentor.json` (wording Proposed, D-012), `src/game/practice.ts` (`practise`), and a Practice runes screen on the title menu (trace, grade, one fault, replay, full breakdown). Loads on first tap; first load 19.7 KB gzip. The smoke test traces Ignis out of order offline.
- 2026-12-06 P1.S3 rune recogniser and grader merged ([PR 6](https://github.com/DdraigFawr13/Project-Merlin/pull/6)): `src/engine/runes` (`createReader`, `readCast`, `defaultReader`), own $Q implementation (licence row in DATA-SOURCES), per-stroke grader (count, order, direction, shape, slant, duration), placeholder shapes for all 6 slice words in `src/data/runes.json`. Numbers and shapes Proposed in D-011. Unreadable runes return `cast: null` with the index; the game asks for a retrace.

## Next

1. P2.S2 rune circles: own designs inspired by Witch Hat Atelier's rune circles, simplified so they trace well on a phone (Morgan, 2026-12-06). Round `questions-rune-circles-1` sent (ring drawn for you or by you, today's shapes or new arc-and-line glyphs, ring per rune or circle per spell); build waits for the answers. Then P2.S3 (Morgan): cleaner guide screens, a more mystical UI and a new colour scheme, after its own style round with pictures.
2. Morgan installs the slice from https://ddraigfawr13.github.io/Project-Merlin/ and plays it; record findings. Then tune D-011, D-013 and D-014 on real play; built traces are not evidence (VER-07).
3. Plan the next phase from CONCEPT "Scope and roadmap" with `planning-interview` once the slice has been played; include D-011's Later notes (rune art direction, unreadable-rune stakes).

## Pages

- Live app (GitHub Pages, from `main`): https://ddraigfawr13.github.io/Project-Merlin/ (deployed commit in `/version.txt`).
- Ledger (progress page, `ledger` skill; source `docs/ledger.html`): https://claude.ai/artifact/Xu5KxvBmNR2UfMMoixUsdw, republish to the same link after each update.
- Form inbox: https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG (rounds: `spec-approval-first-1`, closed; `questions-casting-tuning-1`, closed; `questions-slice-text-1`, closed; `first-deploy-1`, closed; `questions-rune-circles-1`, open).

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward (pitch open question).
- Narrator on a hosted model (needs a small server for the key) or on-device (pitch open question; not needed for the slice).
- Book I length: 5 or 6 chapters (pitch open question).

## Decisions since the last plan update

- 2026-12-06 D-015 stricter grading, stroke guides, Show rune toggle (Morgan's play feedback); D-016 app named Magus.
- 2026-12-06 D-010 to D-014 Accepted on Morgan's form answers; Maren warmer; rune shapes for play-testing only.
- 2026-12-06 D-014 mage sheet, dusk ritual and first save (method accepted; numbers, text and location Proposed).
- 2026-12-06 D-013 Prologue, fight and partly known words (method accepted; text and numbers Proposed).
- 2026-12-06 D-012 mentor v1 method (accepted); line wording (Proposed).
- 2026-12-05 D-001 to D-005 from the pitch: PWA first, Latin spell words, four classes, authored beats plus narrator, no hardware at launch.
- 2026-12-06 D-011 rune recogniser method (accepted); shapes, thresholds and costs (Proposed).
- 2026-12-06 D-010 casting engine interface (accepted) and tuning numbers (Proposed).
- 2026-12-06 D-006 mode Prototype (Morgan); D-007 layers core, node-web, game (assumed); D-008 first spec approved; D-009 Svelte 5 + Vite + vite-plugin-pwa (Morgan).
