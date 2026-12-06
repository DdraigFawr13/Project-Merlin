# UI style

<!-- Template from the `ui-style` skill. Fill each section from the taste board picks and the project's files; keep these prompt comments. Never write a value from memory (WS-06). -->

## Target devices
<!-- Devices and widths in px, and which width is first (mock-ups and checks start there). Write the minimums as `Minimum text: <n> px` and `Minimum tap: <n> px`; `ui-mockups` reads them for its lint. Take these from the project's docs; if none say, ask Morgan. -->

Phones in portrait, installed as a PWA (`docs/specs/first.md`). First width: 390 px (the smoke test, `scripts/smoke.mjs`). Must also fit 360 px without sideways scroll.

Minimum text: 12 px (the online line and small labels; body text is 17 px)
Minimum tap: 40 px (rune picker buttons measure about 43 px tall at 390 px, 2026-12-06)

## Idea
<!-- The look in two sentences, from the taste board picks. -->

Starlit Vellum with gold rings (D-018, round `taste-board-1`): a deep night-blue sky with a faint, still starfield, pale gold for the magic and a softer gold for the rune rings. Quiet and calm, so the rune being traced is always the brightest thing on screen.

## Tokens
<!-- Colours and spacing as named tokens, for light and dark. Screens use the names, never literal values. -->

Dark only (`color-scheme: dark`). The values live in `src/app.css` `:root` (SRC-01); use the names.

- `--bg`, `--bg-glow`: the sky and its lighter glow near the top.
- `--surface`, `--line`: cards, buttons and pads, and their edges.
- `--text`, `--muted`: body text and secondary text.
- `--ring`: rune rings (`src/ui/RingMarks.svelte`).
- `--accent`, `--accent-deep`, `--glow`: gold for links, the chosen item and a lit ring; the primary button fill; soft glows.
- `--good`/`--good-line`, `--warn`/`--warn-line`: Strong or Sound, and Weak or fizzle.
- `--stroke-1..3`: rune guide strokes in drawing order.

## Type
<!-- Faces, sizes and number settings (tabular figures, units). Copy settings from the accepted specimen, not from memory (adventure-manager LESSONS:10). -->

`--serif` for titles and story text, `--sans` (system UI) for controls, labels and numbers. Body 17 px / 1.5 (`src/app.css`). No web fonts: the app must start offline.

## Controls
<!-- Buttons, sheets, inputs: how each looks and how it answers a tap (done, waiting, or refused and why). -->

- Buttons: `--surface` fill, `--line` edge, rounded; the primary one has a gold edge. Disabled ones fade and say why nearby (for example "No runes yet").
- Choices (rune pickers): radio buttons; the chosen one gets a gold edge and gold text.
- Switches (Show rune): `role="switch"`, label beside it.
- The trace pad always shows the rune ring under the ink; the rune guide is faint under it when Show rune is on.

## Layout and sizes
<!-- Columns, gutters and spacing at each target width; what moves or hides at each width. -->

One column, 20 px side gutters (more where the phone has a safe-area inset), everything stacked. The trace pad is square and as wide as the column. Nothing moves or hides by width.

## Avoid
<!-- The master Avoid list is linked below. Add this project's own items under Project, each tagged (lint) or (look) and ending with its source in brackets. -->
Master list: `../.claude/skills/ui-style/references/avoid.md` (the path from `docs/`; from another folder, make it relative to that folder).
### Project

- (look) Rune guides crowded with marks: one arrow halfway and one at the end per stroke, numbers off the line, thin strokes. [Morgan, 2026-12-06: "make those direction and strike screens look cleaner"]
- (look) Copied rune art: rune circles are inspired by Witch Hat Atelier, never copied. [D-011, D-017]
- (lint) Hard-coded colours in components: use the tokens. [D-018]

## Pitfalls
<!-- The master Pitfalls are linked below. A LESSONS `ui` entry at count 2 becomes a Project pitfall here, ending with its source in brackets (SRC-05). -->
Master list: `../.claude/skills/ui-style/references/avoid.md`.
### Project

- Attribute spreads (`{...t}`) in small SVG components pull Svelte's spread runtime into the first load; write attributes by name. [LESSONS bundle, 2026-12-06]

## Where facts live
<!-- The files that hold the names, numbers and options screens show (content files, schemas, rules), plus docs/DECISIONS.md. Mock-ups take facts only from these. -->

- Runes, hints and costs: `src/data/runes.json`. Spell words: `src/data/words.json`.
- Story, enemies and lines: `src/data/prologue.json`, `src/data/mentor.json`.
- Sheet numbers: `src/data/progress.json`.
- Rules and choices: `docs/DECISIONS.md`.

## New-screen checklist
<!-- Run before calling a screen done. Add project items at the end. -->
1. Colours and faces come from Tokens and Type; no literal values.
2. Fits the first target width without sideways scroll; text and taps meet the minimums.
3. Every view state screenshotted (normal, empty, alert, loading).
4. New class names grepped against the CSS.
5. Every tap answers on the same screen (done, waiting, or refused and why).
6. Buttons, alerts and empty states worded on purpose; no Avoid-list copy.
7. The built screen screenshotted at the same width beside its approved mock-up; differences listed for Morgan.
8. Runes are drawn inside their ring, and any guide uses `RuneGuide` so order and direction look the same everywhere.
9. The first-load line stays under its 25 KB budget after the build.
