# Agent instructions

Project Merlin, the app Magus (D-016; Book I is The Ember Archive): a phone RPG (installable PWA) where every spell is really cast by tracing, speaking or swinging the phone, then graded, and a mentor teaches the player to cast better. One owner, solo hobby build.

Shared rules come from AI-Master-Instructions and load through CLAUDE.md (`.claude/master/RULES.md`). This file holds only what is specific to this project. Keep it under 80 lines.

## Read first

1. `docs/HANDOFF.md`: current state and next step.
2. `docs/DECISIONS.md`: settled rules. At session start read only the headings (`grep '^## D-'`); open an entry when the task touches it.
3. `docs/LESSONS.md`: entries for the area you are about to work in.
4. `docs/specs/first.md`: the vertical slice. Stack: Svelte 5 + Vite + vite-plugin-pwa, single-page app, no server (`docs/research/2026-12-06-ui-framework.md`). `docs/CONCEPT.md` is the pitch (the charter); open only the section the task needs.
5. `docs/UI_STYLE.md`: the look (Starlit Vellum, D-018), tokens and the new-screen checklist, before any UI change.

## Local checks (run before pushing)

- Every push: `node .claude/master/sync.mjs --check`.
- Every push: `npm run check` (Prettier, svelte-check, Vitest, build, first-load budget). Budget 30 s; measured 4.3 s on a cloud container (2026-12-06).
- UI changes: `npm run build && npm run test:browser` (offline smoke at 390 px; uses the container's Chromium, WEB-05). Budget 30 s; measured 1.2 s.
- After changing `public/icons/icon.svg`: `node scripts/make-icons.mjs`.

## What CI runs

- **CI** (`ci.yml`): one Linux job on PR updates (not drafts) and `main` pushes: `npm ci`, the drift check and `npm run check`. Changes only to `**/*.md` or `docs/**` skip it.
- **Delete merged PR branches** (`prune-merged-branches.yml`): on PR close.
- **Deploy to GitHub Pages** (`deploy-pages.yml`): on `main` pushes that change code; runs `npm run check`, stamps `version.txt` with the commit, deploys; queued, never cancelled. First deploy approved by Morgan (`docs/security/first-deploy.md`).

## Project rules

- The casting engine (recognise, grade, potency) is a standalone module that never sees story state. It takes a cast and returns `{spell, grade, faults, potency}`, so Pantheon could call it later (CONCEPT "Technical architecture", "Relationship to Pantheon").
- The rules engine decides every outcome. The AI narrator and mentor only describe results and reword hints; they never change a diagnosis, stat or reward (GAME-03).
- Fault detectors are rule-based and deterministic: the same mistake always gets the same diagnosis. The mentor names one fault per cast, the largest.
- Stats come only from measured casting. Mana cost depends only on the words used, never on the grade.
- Runes, words, enemies, chapters and perks are JSON data, not code (GAME-04).
- Input capture, grading and rules run on the phone and work offline. Only the narrator needs the network, and it falls back to authored text.
- No model identifier or API key in source. The narrator key lives only in the serverless proxy (SAFE-02).
- Grading models and recognisers (phoneme model, $Q, DTW) are third-party: record each in `docs/DATA-SOURCES.md` with its licence before use (SAFE-05).
- Later hardware: spells send only allowlisted device commands and value ranges; heat, flame and mains loads are never addressable; the narrator never has device access.

## Overrides

Master rules this project deliberately changes. Each line names the rule id and the reason; the same entry is in `.ai-master.json` "overrides".

- **WS-02** Ask before building a major system or deciding something that changes the goal. After the first spec is approved, build each ask in this session; split a big ask into slices. The CTX-05 slice stop applies at the end of the ask.
