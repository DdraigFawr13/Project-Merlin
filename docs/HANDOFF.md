# Handoff

Updated: 2026-12-06 (ledger and form inbox added). A fresh session must be able to continue from this file alone. Keep it to 60 lines; move finished entries to `docs/archive/handoff-YYYY-MM.md`.

## Phase

P0 Setup: the repo is bootstrapped on AI-Master-Instructions v9.2.0, mode Prototype (D-006). Bootstrap merged (PR 1). The one-page spec `docs/specs/first.md` (touch-only vertical slice) is Approved (D-008). Building P1.S1 (app shell and offline install) on draft PR 4; the stack (D-009) waits on Morgan's framework card. Charter: `docs/CONCEPT.md` (Morgan's pitch, 2026-12-05).

## Plan map

Shown at the start of a session and when asking the owner to approve a PR or a merge (WS-08). One line per step, marked done ✔, now ▶ or later ○.

- ✔ P0.S1 Bootstrap ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1), merged): master rules, skills, hooks, starter docs, CONCEPT, CI drift check.
- ✔ P0.S2 First spec approved on the inbox, round `spec-approval-first-1` (D-008).
- ▶ P1 Vertical slice, built ask by ask, each a PR: S1 app shell and offline install · S2 casting engine and potency · S3 rune recogniser and grader · S4 mentor v1 with replay · S5 Prologue and Ash Wraith · S6 mage sheet and dusk ritual.
- ○ Later phases per CONCEPT "Scope and roadmap": voice, wand, Sanctum, perks, narrator, hardware last.

## Just done

- 2026-12-06 P1.S1 built on PR 4: Svelte title screen, PWA manifest and icons, offline service worker, `npm run check`, offline smoke test; quick research note on the UI framework.
- 2026-12-06 First spec approved, no default vetoed (D-008); round closed.
- 2026-12-06 Ledger page and form inbox published, HANDOFF Pages list ([PR 2](https://github.com/DdraigFawr13/Project-Merlin/pull/2), merged); first spec sent as round `spec-approval-first-1`. Morgan applied the project instructions and left Project-Merlin as the project's only repo, so repo hooks run in its sessions (master D-090).
- 2026-12-06 P0.S1 bootstrap merged ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1)); `main` is the default branch, auto-delete of head branches is on (Morgan).

## Next

1. When Morgan answers the framework card: set D-009 Accepted (or rebuild the shell on the chosen option), mark PR 4 ready and merge when CI is green.
2. P1.S2 casting engine and potency formula as a standalone tested module (GAME-01, GAME-02).

## Pages

- Ledger (progress page, `ledger` skill; source `docs/ledger.html`): https://claude.ai/artifact/Xu5KxvBmNR2UfMMoixUsdw, republish to the same link after each update.
- Form inbox: https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG (rounds: `spec-approval-first-1`, closed).

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward (pitch open question).
- Narrator on a hosted model (needs a small server for the key) or on-device (pitch open question; not needed for the slice).
- Book I length: 5 or 6 chapters (pitch open question).
- Hosting for the installable app; a first public deploy needs `security-check` and Morgan's approval.

## Decisions since the last plan update

- 2026-12-05 D-001 to D-005 from the pitch: PWA first, Latin spell words, four classes, authored beats plus narrator, no hardware at launch.
- 2026-12-06 D-006 mode Prototype (Morgan); D-007 layers core, node-web, game (assumed); D-008 first spec approved.
