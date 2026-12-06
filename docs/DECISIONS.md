# Decisions

Settled rules for this project. Not a changelog: an entry stays while the rule is in force. Change a rule here in the same change that changes the behaviour. Mark ideas Proposed until the owner approves them; mark retired entries SUPERSEDED with a pointer, never delete them.

D-001 to D-005 are the "Decisions made" in Morgan's pitch of 2026-12-05 (`docs/CONCEPT.md`).

## D-001 Platform: installable phone web app first

- **Status:** Accepted (2026-12-05)
- **Decision:** Ship as an installable PWA on iPhone and Android. No app store, no extra hardware.
- **Why:** Pitch, "Decisions made".

## D-002 Spell language: Latin-flavoured words

- **Status:** Accepted (2026-12-05)
- **Decision:** Spell words are Latin-flavoured (Ignis, Aqua, Lux, Sphaera, Magna); grammar is Element + Form, optional Target and Power.
- **Why:** Pitch, "Decisions made" and "Spell grammar".

## D-003 Classes: Runesmith, Cantor, Wandwright, Warden

- **Status:** Accepted (2026-12-05)
- **Decision:** Four classes, one per way of casting (rune, voice, wand, real-world ritual).
- **Why:** Pitch, "Decisions made".

## D-004 Story engine: authored beats plus AI narrator

- **Status:** Accepted (2026-12-05)
- **Decision:** Hand-authored chapter beats with an AI narrator working inside them, sharing Pantheon's narration approach. Merging into Pantheon stays open as a later option, tested by a one-chapter crossover.
- **Why:** Pitch, "Decisions made" and "Relationship to Pantheon".

## D-005 No hardware at launch

- **Status:** Accepted (2026-12-05)
- **Decision:** No hardware at launch. Smart-home effects and a custom wand are optional later upgrades.
- **Why:** Pitch, "Decisions made".

## D-006 Project mode: Prototype

- **Status:** Accepted (2026-12-06, Morgan on the mode card)
- **Decision:** AI-Master-Instructions mode Prototype: one one-page spec (`docs/specs/first.md`), then each ask built in the same session.
- **Why:** The pitch's first target is a playable vertical slice to prove graded casting is fun. Move to Full later with the `change-mode` skill if the project outgrows it.

## D-007 Layers: core, node-web, game

- **Status:** Assumed (2026-12-06)
- **Decision:** `.ai-master.json` layers are `core`, `stacks/node-web` and `project-types/game`.
- **Why:** The pitch names a TypeScript PWA (node-web) and an RPG with a deterministic rules engine and an AI narrator (GAME-01 to GAME-07). Supabase and Expo are not used: the narrator proxy is "a small serverless function" with no host chosen yet.

## D-008 First spec approved with four defaults

- **Status:** Accepted (2026-12-06, Morgan: "Approve" on inbox round `spec-approval-first-1`, no default vetoed, nothing under "What did I miss?")
- **Decision:** `docs/specs/first.md` is approved. Its defaults stand: (1) scenes are text-forward with spell effects only until art direction is decided; (2) Claude draws the rune templates from the pitch's rune names, then Morgan traces runes to compare; (3) the Lux-at-dusk ritual uses the phone's location only to work out sunset time, kept on the phone; (4) Claude researches the UI framework at quick depth before the build and asks the cost first.
- **Why:** Prototype mode (D-006): the one spec is approved, so P1 is built ask by ask in one session, each step a PR that merges when checks pass (GIT-07).

## D-009 UI stack: Svelte 5, Vite, vite-plugin-pwa

- **Status:** Accepted (2026-12-06, Morgan picked "Svelte 5 + Vite (recommended)" on the framework card; covers the new runtime dependencies, SAFE-01)
- **Decision:** A single-page app built with Svelte 5 (5.60.2), Vite (8.4.1) and vite-plugin-pwa (2.0.0), all MIT, versions pinned exactly. Rune tracing and replays draw on a plain canvas outside the framework. TypeScript 6.0.3, not 7, because svelte-check 4.7.9 supports TypeScript 5 and 6 only. First-load budget 25 KB gzip (first build 17.3 KB).
- **Why:** Quick research `docs/research/2026-12-06-ui-framework.md`: small compiled UI with simple state for scenes and the mage sheet; Solid 2.0.0 is a weeks-old major; React is heavy for phones.

## D-010 Casting engine: interface and tuning defaults

- **Status:** Accepted, interface and tuning numbers (spec D-008, P1.S2; Morgan's form round `questions-casting-tuning-1`, 2026-12-06: no default vetoed).
- **Decision:** `src/engine/casting` exposes one pure function, `resolveCast(cast, lexicon, ctx)`, used for both preview and commit. A cast is the recognised words in order, each with a grade (0 to 100) and its faults; the result is `{spell, grade, band, faults, primaryFault, potency, mana, fizzled, fizzleReason, critical, rulesVersion}`. It imports only its own folder and `src/data/words.json`, reads no clock or randomness, and a test enforces this. Bands, Q(g), the potency formula, Magna's ×3 cost and half mana for unknown words follow the pitch exactly. Grammar is Element, Form, optional Target, optional Power, in that order, each once; anything else fizzles (fusion comes later). Proposed defaults, all data except the first: (1) a cast's grade is the mean of its word grades, rounded to a whole number; (2) mana Ignis, Aqua, Lux 2, Sphaera 3, Unda 4; (3) base B Sphaera 10, Unda 8; (4) Magna potency multiplier M = 2 (pitch gives only its ×3 cost); (5) a grammar or unknown-word fizzle still charges mana from the words used, and a missing affinity counts as 1.
- **Why:** The pitch sets the formula but not these numbers (WS-06: labelled assumptions). With M = 2 against ×3 cost, a clean Magna is worth it and a sloppy one is expensive and weak, which is the pitch's lesson. Partially known words casting at a reduced grade waits for the recogniser (P1.S3).

## D-011 Rune recogniser: shapes, thresholds and grading costs

- **Status:** Accepted for the slice (spec D-008, P1.S3; Morgan's form round `questions-casting-tuning-1`, 2026-12-06): method, numbers and strictness as proposed; an unreadable rune asks for a retrace at no cost. The shapes are accepted for play-testing only: Morgan wants better runes later (see Later below).
- **Decision:** `src/engine/runes` reads a touch trace in two passes. Pass 1 is our own $Q implementation (32 points, LUT lower bounds, early abandoning); a rune further than mean squared distance 0.025 from every template, or under 24 px, is unreadable and the cast asks for a retrace rather than guessing. Pass 2 pairs drawn strokes with template strokes (all orders tried, either direction) and charges grade points per fault: wrong stroke count 20, wrong order 12, each stroke backwards 8, shape per stroke 300 x (mean distance - 0.05 of the rune's size) capped at 30, slant 1 per degree beyond 6 up to 15 (none for Sphaera, which looks the same turned), duration outside the rune's band up to 10. Grade = 100 - total, so a rune drawn in the wrong order still casts (Sound, 88). Runes, bands and costs are data in `src/data/runes.json`. Placeholder shapes (replaced by D-017's rune circles): Ignis a point-up triangle, Aqua point-down, Lux a three-line star, Sphaera a clockwise circle from the top, Unda one and a half waves, Magna an M.
- **Why:** The pitch names $Q and the fault kinds but no numbers or shapes (WS-06: labelled assumptions). Slant is its own fault so a neat, tilted rune is told it leans instead of getting a shape fault on every stroke. On built traces (no real phone traces yet) the recogniser picked the right rune in 100% of 4,800 casual casts across 20 seeds; real traces from Morgan's phone are the evidence that counts (VER-07).
- **Later (Morgan, 2026-12-06, Proposed until planned):** (1) rune art inspired by the rune circles and rune language of Witch Hat Atelier: own designs, not copies of that manga's glyphs (SAFE-05); (2) on higher-stakes quests where the mentor is not present for training, an unreadable rune fizzles and costs the spell's mana. Both go into the next phase's planning.

## D-012 Mentor v1: one line per cast, replay over the ideal

- **Status:** Accepted (spec D-008, P1.S4; Morgan's form round `questions-slice-text-1`, 2026-12-06): method and lines as written, with "a little more warmth" added. Each line keeps its one named fix and gains a short encouraging clause in `src/data/mentor.json`.
- **Decision:** The mentor (`src/mentor`) names exactly one thing per cast, in this order: an unreadable rune (asks for a retrace), a rune read as another than the one chosen (misread), else the casting engine's `primaryFault` (the largest cost), else praise. Each grader fault code has one line in `src/data/mentor.json`, filled with the rune's name, the stroke's ordinal from `segment`, counts and the duration band; a shape fault with no stroke (wrong stroke count) gets a whole-rune line. The replay scales the template to the trace's own size and centre, marks the template stroke named by `segment` (nothing for whole-rune faults: count, slant, timing), and redraws the trace at the speed it was drawn. Practice (`src/game/practice.ts`) runs read, resolve, line and replay in one pure call; the screen only shows it.
- **Why:** CONCEPT "Mentor design": one fault per cast, deterministic, replay with the weak segment highlighted, full breakdown one tap away (a details list). Misread comes first because a wrong rune makes every fault after it meaningless. The marked stroke is the template's, since the grader does not yet export which drawn stroke it paired; adding that is a later step if the replay needs it.

## D-013 Prologue, Ash Wraith fight and partly known words

- **Status:** Accepted (spec D-008, P1.S5; Morgan's form round `questions-slice-text-1`, 2026-12-06): Prologue text kept for the slice, Wraith difficulty as proposed, no default vetoed. Retune on real play.
- **Decision:** Partly known words cast (they never count as unknown) at a reduced grade: each one adds a `partly-known` fault costing `partlyKnownCost` grade points (15, data in `src/data/words.json`, rules version 2), floored at 0, so the mentor names it when it is the largest cost. Mana is unchanged (words only). The Prologue is data in `src/data/prologue.json`, run by `src/game/prologue.ts` (pure): 3 text-forward scenes (The Cold Hearth, Water and Ash, The Ash Wraith). The player starts knowing Ignis, Lux and Sphaera, learns Aqua fully and Unda partly in scene 2, and finds Magna (partly) in scene 3. Each cast step accepts certain elements and also offers a non-magical way through (CONCEPT "Story and quests"). A spell is cast rune by rune: each rune is read when added (unreadable asks for a retrace at once), then Cast resolves all of them. Maren names one thing per spell: grammar, then the first unknown word, then the largest fault, else praise; the replay shows the rune that line is about. Fight: player 24 life and 24 mana, +3 mana a turn, "Steady your breath" gives +8, never above 24; a spell you cannot pay for is refused and the turn does not pass. Ash Wraith 60 life, affinity Ignis 0, Aqua 2, Lux 1, four moves in a fixed telegraphed round (Cinder Lash 4, Choking Ash 6, Gather Embers 0, Firestorm 9). Damage is potency rounded. Defeat lets the player face the Wraith again at once. No save yet: progress lasts while the screen is open.
- **Why:** The pitch says partly known words cast at a reduced grade but gives no number (WS-06: labelled assumption); making it a fault keeps one rule for what the mentor names. With these numbers three clean Aqua Sphaera casts win, a clean partly known Magna does not one-shot the Wraith, Ignis does nothing, and a player who only waits loses on turn 6 (tests in `tests/game/prologue.test.ts`). Art direction is still open, so scenes are text-forward. Proposed: saves come with the mage sheet (P1.S6), the first state worth keeping between sessions.

## D-014 Mage sheet, dusk ritual and the first save

- **Status:** Accepted (spec D-008, P1.S6; Morgan's form round `questions-slice-text-1`, 2026-12-06): numbers as proposed, no default vetoed; dusk offers the player's place, rounded and kept on the phone, with a set time as the alternative.
- **Decision:** The sheet's rules are pure functions in `src/game/progress.ts` with numbers in `src/data/progress.json`. Precision is the rounded mean of the latest 20 rune tracing grades (each rune's own grade, before any partly-known cost), from Practice and from every spell actually cast. XP: every cast by band (fizzle 1, Weak 2, Sound 4, Strong 6, same for a practised rune), each Prologue step the first time (scenes 10, Ash Wraith 50), dusk 25. Level L to L+1 needs 50 x L XP; level rewards (slots, mana, perk points) wait for a later phase. Mastery is per spell (element + form; the power word does not split it): Strong casts reach Adept at 3 (+5% potency to that spell only), Expert at 10 (+10%), Mastered at 25 (+15%); the bonus is a perk in the casting engine, so grade and mana never change. The dusk ritual (`src/game/dusk.ts`): a Lux spell that casts within 15 minutes of sunset, once per local day, for 25 XP and a count of dusks kept; no streak to lose. Sunset is worked out on the phone from the player's place, rounded to 0.1 degree (about 11 km) and kept only on the phone, or from a dusk time the player sets instead. The first save (`src/game/save.ts`, GAME-05): version 1 in localStorage under `ember-archive/save`, holding the sheet and the dusk setting; older versions run an upgrade chain on load; a damaged or newer save turns saving off and offers "Start a fresh sheet", which first copies the old text to `ember-archive/save-unreadable`. Prologue progress itself is not saved.
- **Why:** CONCEPT "Advancement" and "Rituals" give the shape but no numbers (WS-06: labelled assumptions). Counting the tracing grade keeps Precision an honest measure of the hand, not of what the player knows. A set time is offered so the ritual works without sharing a place. Saving the sheet first follows D-013's proposal: it is the first state worth keeping between sessions.

## D-015 Stricter rune grading, stroke guides and the Show rune toggle

- **Status:** Accepted (Morgan's direct feedback after first play on the phone, 2026-12-06: "stricter grading", "show the orders of the lines better", "show direction to draw better", "a toggle on the prologue to show the rune"). The new numbers are a first step for Morgan to push further on play.
- **Decision:** Grading costs in `src/data/runes.json` (runes rules version 2), old → new: wrong stroke count 20 → 30; wrong order 12 → 20 (an out-of-order rune is now Sound 80, not 88); each backwards stroke 8 → 15; shape tolerance 0.05 → 0.035 of the rune's size, then 300 → 500 points per unit, cap 30 → 40 per stroke; slant free up to 6° → 4°, then 1 → 1.5 points per degree, cap 15 → 20; duration cap 10 → 15. Recognition (what counts as readable) is unchanged. Every guide (Practice, the replay, the Prologue) shows each stroke in its own colour (1 ember, 2 gold, 3 teal) with its number at its start, arrowheads along it in the drawing direction and one at its end, and draws the strokes one after another in order (tap to watch again; still for reduced motion). Geometry in `src/mentor/guide.ts`, drawing in `src/ui/RuneGuide.svelte`. In the Prologue and fight, a "Show rune" switch above the pad lists the runes the player knows and lays the chosen one, faint, under the pad to trace over; it stays on for the session and changes no grade. P2.S5 (Morgan, 2026-12-06: "I want that for all of them"): every rune's guide draws itself when it is shown or picked, not only the first one on screen, and the replay's ideal draws itself stroke by stroke (0.6 s per stroke) before the player's trace plays over it.
- **Why:** Morgan found grading too lenient and the stroke order and direction hard to read from the small grey icons. On built traces (seeded, 240 runes per hand; not phone evidence, VER-07): a careful casual hand goes from 239 to 218 of 240 Strong (now 19 Sound, 3 Weak); a careless hand (wobble 8-16 px, tilt up to 15°, 237 of 240 readable) goes from 161 Strong, 69 Sound, 7 Weak and no fizzles to 43 Strong, 82 Sound, 73 Weak and 39 fizzles (68% to 18% Strong). A test keeps the careless hand at or under 25% Strong. Shape tolerance stopped at 0.035: at 0.03 a perfectly drawn stroke picks up a small shape fault when its neighbour is misdrawn (the shared frame moves), which would blame the wrong stroke. Tracing over the guide is allowed without a cost because it is a learning aid the player turns on; whether it should cost later (higher-stakes quests, D-011 Later) is for the next phase's planning.

## D-016 The app is called Magus

- **Status:** Accepted (Morgan, 2026-12-06: "the app itself should be called magus").
- **Decision:** The installed app name, home-screen label, page title and title screen say Magus. "The Ember Archive" stays the name of Book I and the order's library in the story; the title screen reads "Book I · The Ember Archive" under "Magus". The repo and project keep the name Project Merlin.
- **Why:** Morgan's naming. Keeping Ember Archive as the setting avoids rewriting the Prologue and the pitch's world.

## D-017 Rune circles: a ring per rune, new glyphs inside it

- **Status:** Accepted (Morgan's form round `questions-rune-circles-1`, 2026-12-06: every recommendation picked, no default vetoed). Supersedes D-011's placeholder shapes; D-011's method and D-015's grading numbers stand.
- **Decision:** Every rune sits in a ring the game draws (outer and inner circle with eight ticks, `src/ui/RingMarks.svelte`); the player traces only the glyph inside it. New glyphs, our own designs built from arcs and lines and fitted to a 10-90 box in `src/data/runes.json` (runes rules version 3): Ignis a bowl (right rim, down, round to the left rim) then the flame straight up; Aqua a drop from its tip round and back, then a short line down its middle; Lux a horizon left to right, then the sun's arc rising over it; Sphaera one clockwise circle from the top; Unda one and a half waves; Magna a two-peaked crown in one stroke. Casting stays rune by rune; after a cast the spell is shown as one circle (`src/ui/SpellSeal.svelte`): the first rune's glyph in the middle, the rest as small seals on the rim from the top. The ring glows ember on Strong or Sound, dims on Weak and cracks on a fizzle. Practice, the Show rune switch, the guides and Maren's replay all draw the ring. Prologue lines describing rune shapes now describe the drop and the crown. Two reader changes keep the new shapes honest: a rune drawn with the wrong number of strokes must match within mean squared distance 0.0125 (half the usual 0.025) to be read, and per-stroke shape is graded after re-centring on the median point offset, so a well-drawn stroke is not charged for its neighbour's error.
- **Why:** Morgan asked for rune circles in the spirit of Witch Hat Atelier, simplified to trace well on a phone. They are inspired by that style only; no glyph is copied (SAFE-05). On built traces (seeded, 240 runes per hand; not phone evidence, VER-07) the new set is read right on 240 of 240 careful and 240 of 240 careless runes; careless runes grade 35 Strong, 108 Sound, 63 Weak, 34 fizzle. Without the wrong-count limit, the unit test's zigzag scribble read as Aqua (distance 0.0169). Without the median re-centring, a bent Ignis flame also charged the perfect bowl 1 point.

## D-018 The look: Starlit Vellum, and cleaner rune guides

- **Status:** Accepted for the look's direction (Morgan's taste board `taste-board-1`, 2026-12-06: kept Starlit Vellum, Moonlit Chalk and Gilded Ember, cut Verdigris Grimoire, no notes). Morgan then chose Starlit with gold rings to lead (2026-12-06, in the thread; it replaces the card tap for plain Starlit Vellum). Token values derived from the sample are Proposed.
- **Decision:** Dark night-blue sky (`--bg` #121a30) with a faint still starfield, pale gold (`--accent` #d8b866) for magic and the chosen item, soft gold (`--ring` #b99d5c) for rune rings; colour tokens renamed by role (`--bg`, `--surface`, `--line`, `--text`, `--muted`, `--accent`, `--good`, `--warn`) in `src/app.css`, and components use only the names. The title shows a ringed Ignis emblem that breathes slowly instead of the hearth flame. Rune guides are cleaner: strokes 3.5 units wide instead of 6, one arrowhead halfway along each stroke (none on a stroke under 0.3 of the box) plus one at its end, and each number in a smaller badge just outside its stroke's start, facing away from the glyph and clear of every line and earlier number (`src/mentor/guide.ts`). The style doc is `docs/UI_STYLE.md`.
- **Why:** Morgan asked for cleaner direction and stroke screens, a more mystical UI and a new colour scheme. Arrows spaced by length crowded long strokes (Sphaera had four), and numbers sat on the line where the next stroke often starts. Moonlit Chalk and Gilded Ember stay on file as kept alternatives; swapping to one changes only the token values in `src/app.css` and the theme colour in `index.html` and `src/pwa/manifest.ts`.

## D-019 Smooth rune curves, a wobble fault and kinder proportions

- **Status:** Accepted for direction (Morgan, 2026-12-06, after play: "the logo isn't even properly curved line it's segmented"; grading card "Kinder to careful traces", then in words "stricter for bad drawings and ... a little stricter for the wobbles as well"). Numbers Proposed until tuned on real play. Supersedes D-015's shapePerUnit 500; runes rules version 4.
- **Decision:** Rune templates are drawn as smooth curves through their points (`smoothPath`, `src/mentor/replay.ts`): bends under 45° become Catmull-Rom curves, sharper turns (crown peaks, the drop's tip) stay corners. The guides, the spell circle, Maren's replay, the title emblem and the new app icon (gold ring and Ignis on night blue) all use it; the player's own ink is drawn as traced. Grading (`src/engine/runes/grade.ts`, `src/data/runes.json`): a new `stroke-wobble` fault per stroke, the shake left after taking away the stroke's slow bend, measured on points spaced evenly across the rune, beyond what the pattern itself scores; free up to 0.005 of the rune's size, then 2500 points per unit, at most 20 per stroke; Maren names the shaking stroke. A rune stretched up to 12% wider or taller than the pattern is fitted before shape is graded (`proportionTolerance` 0.12). Shape costs more beyond its tolerance (`shapePerUnit` 650).
- **Why:** Built hands, 240 runes each, seeded (not phone evidence, VER-07), Strong before → after: careful 240 → 226; careful finger (stretched up to 12%, strokes placed up to 4 units off, tilted up to 8°) 219 → 224; casual 223 → 176; shaky (4 to 7 waves per stroke) 240 → 89; careless 35 → 17, with fizzles 34 → 110. All 1,200 read right. Single-stroke runes with long strokes show less wobble on this measure than two-stroke runes; check on real play. Measurement script: project files `p2s4/measure-p2s4.test.ts`.


## D-020 Spell grammar: heart and vessel, one grammar for every method, harsher grading

- **Status:** Accepted for direction (Morgan's form round `questions-spell-grammar-1`, 2026-12-06: every recommendation picked on all five choices). The defaults list and "What did I miss?" were not saved, so they were not reached; the defaults stand as proposed until Morgan says otherwise. All numbers and new glyphs are Proposed until built and tuned on Morgan's play. Changes D-017's "the player traces only the glyph" for forms once built; D-010's mean grade is replaced once built.
- **Decision:** A spell is cast as heart and vessel (`docs/ideas/spell-grammar.md`, model B): the element rune is traced in the middle, the form is traced as the ring around it (Sphaera a circle, Unda an open arc, Murus a diamond), and each modifier is traced big and settles into its notch on the ring. Each part is still read one rune at a time, at its own stage. Every casting method (rune, voice, wand) uses this one grammar, each with its own runes, words or motions (model D). A grammar mistake that leaves a heart and a vessel (parts out of order) is a graded fault that costs points; a missing heart or vessel still fizzles. A spell's grade counts the weakest rune for half, and Strong needs every rune at 90 or more. After a cast the strokes that lost points are marked on the player's own ink with their cost, tap for Maren's line, with a points list one tap away. Potency formula and mana rules are unchanged; fusion waits for a later phase.
- **Why:** Morgan asked how an element and a shape combine ("element or effect, shape or type of spell, then any modifiers"), floated one shared grammar for every method, and asked for harsher grading with reasons shown on the spell. B makes the form visibly hold the element and keeps the reader reading one glyph at a time; D costs nothing because the engine already takes graded words from any grader; the weakest-rune rule targets the sloppy rune the mean hides (92, 88, 61: mean 80 Sound, new rule 71 Weak); the grader already returns each fault's stroke and cost, so the marks are screen work.
