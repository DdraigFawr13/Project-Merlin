# Lessons

One line per mistake. Read the entries for an area before working in it. When a mistake repeats, bump its count; at ×2 it also becomes a rule (in DECISIONS, AGENTS.md, or proposed to AI-Master-Instructions). Mark retired entries SUPERSEDED; never delete them.

Format: `- <area> · <mistake> · <root cause> · <rule> · ×<n> (<YYYY-MM-DD>)`

- browser tests · used Playwright `isVisible({ timeout })` to wait for text after a reload, so the check ran before the screen rendered and failed · `isVisible` never waits; its timeout is ignored · wait with `locator.waitFor()` (or `expect(...).toBeVisible()`) before asserting · ×1 (2026-12-06)
- checks · filtered `npm run check` with a lowercase `error` grep and missed svelte-check's `ERROR` lines, so a type error looked green · grep was case-sensitive and the run's final status wasn't read · filter with `grep -i` and confirm the last step's line (`first load ...`) is present · ×1 (2026-12-06)
- browser tests · the smoke test compared Precision read before the dusk cast with Precision after a reload, so stricter grading of the dusk runes looked like a save bug · the check passed only because every built rune graded 100 · read the value to compare right before the reload it is checked against · ×1 (2026-12-06)
- bundle · a `{...t}` attribute spread in a small SVG component added 2.1 KB gzip to the first load, because Svelte's spread runtime lands in the shared entry chunk · spreads pull runtime that every chunk shares · write attributes out by name in components, and read the budget line after each UI build · ×1 (2026-12-06)
- animation · the rune guide restarted its CSS drawing only when its `play` counter changed, so picking another rune reused the finished elements and only the first rune shown ever animated · a `{#key}` block re-creates elements only for the value it watches, and keyed `{#each}` by index keeps old nodes · key an animated block on its content as well as its replay counter, and smoke-test the second item, not just the first · ×1 (2026-12-06)
