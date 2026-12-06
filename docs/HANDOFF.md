# Handoff

Updated: 2026-12-06 (ledger and form inbox added). A fresh session must be able to continue from this file alone. Keep it to 60 lines; move finished entries to `docs/archive/handoff-YYYY-MM.md`.

## Phase

P0 Setup: the repo is bootstrapped on AI-Master-Instructions v9.2.0, mode Prototype (D-006). Bootstrap merged (PR 1). Next is the one-page spec `docs/specs/first.md` (the touch-only vertical slice), Draft, waiting for Morgan's Approve or Change. Charter: `docs/CONCEPT.md` (Morgan's pitch, 2026-12-05).

## Plan map

Shown at the start of a session and when asking the owner to approve a PR or a merge (WS-08). One line per step, marked done ✔, now ▶ or later ○.

- ✔ P0.S1 Bootstrap ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1), merged): master rules, skills, hooks, starter docs, CONCEPT, CI drift check.
- ▶ P0.S2 First spec: Morgan approves or changes `docs/specs/first.md` on the inbox, round `spec-approval-first-1`.
- ○ P1 Vertical slice (Prototype: built ask by ask in one session once the spec is approved): app shell and PWA, casting engine and potency formula, rune recogniser and grader, mentor v1 with replay, Prologue and Ash Wraith, mage sheet, Lux-at-dusk ritual.
- ○ Later phases per CONCEPT "Scope and roadmap": voice, wand, Sanctum, perks, narrator, hardware last.

## Just done

- 2026-12-06 Ledger page and form inbox published, HANDOFF Pages list ([PR 2](https://github.com/DdraigFawr13/Project-Merlin/pull/2), merged); first spec sent as round `spec-approval-first-1`. Morgan applied the project instructions and left Project-Merlin as the project's only repo, so repo hooks run in its sessions (master D-090).
- 2026-12-06 P0.S1 bootstrap merged ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1)); `main` is the default branch, auto-delete of head branches is on (Morgan).

## Next

1. When Morgan says "approval done": read round `spec-approval-first-1`, record the answers (spec Status, DECISIONS for vetoed defaults), close the round, update the ledger.
2. Before building: pick the UI framework (WS-10 `research` first, cost asked), set up `package.json`, `.nvmrc` and `npm run check`, and add them to CI and AGENTS.md.

## Pages

- Ledger (progress page, `ledger` skill; source `docs/ledger.html`): https://claude.ai/artifact/Xu5KxvBmNR2UfMMoixUsdw, republish to the same link after each update.
- Form inbox: https://claude.ai/artifact/RE54SEntigB56Ze5KAXdsG (rounds: `spec-approval-first-1`, open).

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward (pitch open question).
- Narrator on a hosted model (needs a small server for the key) or on-device (pitch open question; not needed for the slice).
- Book I length: 5 or 6 chapters (pitch open question).
- Hosting for the installable app; a first public deploy needs `security-check` and Morgan's approval.

## Decisions since the last plan update

- 2026-12-05 D-001 to D-005 from the pitch: PWA first, Latin spell words, four classes, authored beats plus narrator, no hardware at launch.
- 2026-12-06 D-006 mode Prototype (Morgan); D-007 layers core, node-web, game (assumed).
