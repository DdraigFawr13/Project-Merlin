# Handoff archive, 2026-12

Finished HANDOFF entries, moved here monthly (CTX-02).

- 2026-12-06 First spec approved, no default vetoed (D-008); round closed.
- 2026-12-06 Ledger page and form inbox published, HANDOFF Pages list ([PR 2](https://github.com/DdraigFawr13/Project-Merlin/pull/2), merged); first spec sent as round `spec-approval-first-1`. Morgan applied the project instructions and left Project-Merlin as the project's only repo, so repo hooks run in its sessions (master D-090).
- 2026-12-06 P0.S1 bootstrap merged ([PR 1](https://github.com/DdraigFawr13/Project-Merlin/pull/1)); `main` is the default branch, auto-delete of head branches is on (Morgan).
- 2026-12-06 P1.S2 casting engine merged ([PR 5](https://github.com/DdraigFawr13/Project-Merlin/pull/5)): `src/engine/casting` (`resolveCast`, pure, standalone, preview and commit), slice words in `src/data/words.json`, 50 Vitest tests incl. determinism and an import guard. Tuning numbers Proposed in D-010.
- 2026-12-06 P1.S1 merged (PR 4): Svelte title screen, PWA manifest and icons, offline service worker, `npm run check`, offline smoke test; quick research note on the UI framework.
- 2026-12-06 P1.S4 mentor v1 with replay merged ([PR 7](https://github.com/DdraigFawr13/Project-Merlin/pull/7)): `src/mentor` (`say`, `buildReplay`), Maren's lines in `src/data/mentor.json` (wording Proposed, D-012), `src/game/practice.ts` (`practise`), and a Practice runes screen on the title menu (trace, grade, one fault, replay, full breakdown). Loads on first tap; first load 19.7 KB gzip. The smoke test traces Ignis out of order offline.
- 2026-12-06 P1.S3 rune recogniser and grader merged ([PR 6](https://github.com/DdraigFawr13/Project-Merlin/pull/6)): `src/engine/runes` (`createReader`, `readCast`, `defaultReader`), own $Q implementation (licence row in DATA-SOURCES), per-stroke grader (count, order, direction, shape, slant, duration), placeholder shapes for all 6 slice words in `src/data/runes.json`. Numbers and shapes Proposed in D-011. Unreadable runes return `cast: null` with the index; the game asks for a retrace.
