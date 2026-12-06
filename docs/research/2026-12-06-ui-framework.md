# UI framework for the Ember Archive PWA

- **Question:** which UI framework for the app shell of a phone PWA whose core is canvas rune tracing (spec `docs/specs/first.md`, D-008 default 4).
- **Depth:** Quick (Morgan: "Go", 2026-12-06). Cost: not measured for this run; the quick-depth range is $0.07-0.74 (measured median range, master routing table).

## Answer

Svelte 5 with Vite 8 and vite-plugin-pwa, as a plain single-page app (no SvelteKit, no server). Rune capture and the replay overlay draw on a plain `<canvas>` with pointer events, outside the framework, so the framework only runs menus, scenes and the mage sheet.

| Option   | Version (npm, 2026-12-06) | For                                                   | Main risk                                                                    |
| -------- | ------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------- |
| Svelte 5 | 5.60.2                    | Compiled, small client runtime; simple reactive state | Svelte-specific syntax (runes)                                               |
| Preact   | 11.3.0                    | Smallest; React-style code                            | More hand-wiring for state                                                   |
| Solid    | 2.0.5                     | Fast fine-grained updates                             | 2.0.0 published 2026-11-17: a weeks-old major                                |
| React    | 19.3.1                    | Largest ecosystem                                     | About 45 KB runtime (secondary source), heavy for WEB-06's first-load budget |
| None     | n/a                       | Smallest                                              | More code for every screen                                                   |

## Findings

- Versions, licences and dates from `npm view <pkg> version license time` in this session: svelte 5.60.2 MIT (2026-12-04), preact 11.3.0 MIT, solid-js 2.0.5 MIT (2.0.0 on 2026-11-17), vite 8.4.1 MIT, vite-plugin-pwa 2.0.0 MIT (2026-10-03), @sveltejs/vite-plugin-svelte 7.3.3 MIT, workbox-window 7.4.1 MIT.
- Svelte 5 is a rewrite first released 2024-10-19: "Svelte 5 is alive" ([svelte.dev](https://svelte.dev/blog/svelte-5-is-alive)).
- Runtime sizes, secondary and unverified: "SolidJS runtime ~7KB gzipped, Svelte 5 ~2-3KB client-only, React 19 ~45KB" ([pkgpulse](https://www.pkgpulse.com/guides/solidjs-vs-svelte-5-vs-react-reactivity-2026)). Inference: any of Svelte, Preact or Solid fits a small first-load budget; measure ours after the first build (WEB-06).
- vite-plugin-pwa generates the service worker and manifest for offline install ([npm](https://npmjs.com/package/vite-plugin-pwa)); 1.3.0 added Vite 8 support ([newreleases](https://newreleases.io/project/npm/vite-plugin-pwa/release/1.3.0)).

## Not searched

- GitHub issues for each option: out of quick depth.
- Papers: not relevant to a UI framework choice.
- Morgan's other repos' LESSONS: only this repo is attached to the project; the local master checkout mentions Vite only for `VITE_*` secrets (keep secrets out of `VITE_` variables).
- Measured bundle sizes and a throttled-phone benchmark: to be measured on our own build.
