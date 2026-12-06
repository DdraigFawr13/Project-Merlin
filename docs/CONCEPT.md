# Project Merlin: Ember Archive spellcasting RPG (concept)

Charter for this project. Transcribed from Morgan's pitch "Project Merlin — Ember Archive Spellcasting RPG Pitch" (2026-12-05, 12 pages, PDF in the claude.ai project files). Diagrams in the PDF (architecture, roadmap) are not reproduced. Decisions taken from it are in `docs/DECISIONS.md` (D-001 to D-005); a change to the concept updates this file and DECISIONS together.

## Pitch

Magus (D-016; earlier working title Ember Archive, now the name of Book I) is a phone RPG in which every spell is really cast: traced, spoken or swung, then graded, and taught back by a mentor until the player genuinely gets better. The story, the fights and the character's power all run on that measured skill. A player who casts well is a stronger wizard, in the game and in fact.

Hook: the first RPG where the magic system is a learnable skill rather than a menu.

## Decisions made

- Platform: installable phone web app (PWA) first. No app store, no extra hardware.
- Spell language: Latin-flavoured words (Ignis, Aqua, Lux, Sphaera, Magna).
- Classes: Runesmith, Cantor, Wandwright and Warden, one per way of casting.
- Story engine: hand-authored chapter beats with an AI narrator working inside them, sharing Pantheon's narration approach. Merging into Pantheon stays open as a later option.
- Hardware: none at launch. Smart-home effects, and later a custom wand, are optional upgrades.

Working assumptions: solo hobby build, evenings and weekends, English-speaking player, iPhone and Android both supported.

## Design pillars and core loop

- Skill is power. Damage, potency, stats and unlocks all come from measured casting quality. There are no points to hand out.
- Real casting: the body does the work. Tracing, speaking and gesturing are the only ways to act on the world.
- Legible mastery: every cast is graded, and the grade explains itself. The mentor names the single largest fault and how to fix it.
- Composable magic: a small grammar of words combines into many spells, including ones the designer never scripted.
- Story with consequences: chapters are hand-authored. How the player casts changes what happens.
- Practice is play: daily rituals and training are the same activity as the game, never a separate chore.

Core loop: a story scene or enemy poses a problem → the player chooses a spell and casts it → the grader scores form → the rules engine turns form into potency and an effect → the narrator describes the result → the mentor gives one correction → XP, mastery and reagents feed advancement → stronger casting opens new chapters.

## Casting and grading

Each cast runs two passes: one recognises which spell was meant, one grades how well it was performed, segment by segment. Recognition decides what happens; the grade decides how strongly and what the mentor says.

| Mode | Input | Recognise | Grade (per segment) | Example mentor line |
|---|---|---|---|---|
| Rune (Runesmith) | Touch trace, 60–120 Hz points | $Q point-cloud match against one or more templates per rune | Shape error per stroke after alignment; stroke order and direction against the template; duration against a target band | "The second stroke of Ignis curls inward too early. Keep it straight to the base." |
| Voice (Cantor) | Microphone, 16 kHz mono | In-browser phoneme model outputs IPA; closest vocabulary word by edit distance | Phoneme substitutions, deletions and insertions per syllable; pace and hesitation | "Sphae-ra: the second syllable lost its r. Roll it lightly." |
| Wand (Wandwright) | Phone accelerometer and gyroscope while a button is held | DTW against gesture templates | Path deviation per phase of the warping path; peak angular speed; smoothness (jerk) | "Your spiral opened on the third turn. Tighten the wrist." |

Mode notes:

- Rune: $Q ignores stroke order and direction by design, so these are checked in the second pass. A rune drawn in the wrong order is recognised but graded down: a teachable fault, not a failed cast.
- Voice: general speech-to-text mishears invented words, so the core loop uses a phoneme recogniser on a closed vocabulary, offline at no per-use cost. A cloud pronunciation-assessment service stays an optional upgrade.
- Wand: templates can be personalised from one sample each. iOS requires a button press before motion data is available; the "Ready wand" button doubles as the capture trigger.

Grade bands (proposed): below 60 fizzles; 60–74 Weak; 75–89 Sound; 90 and above Strong. Only a Strong cast triggers critical effects and counts toward mastery ranks.

Mentor design:

- Fault detectors are rule-based and deterministic, so the same mistake always gets the same diagnosis.
- The mentor reports one fault per cast, the largest. The full breakdown is one tap away.
- Each fault gets a replay overlaying the player's trace, phoneme strip or motion path on the ideal, with the weak segment highlighted.
- The AI narrator may reword a hint in the mentor's voice but never changes the diagnosis.
- Faults that repeat across sessions become a suggested drill in the training yard.

## Spell grammar

A spell is Element + Form, optionally modified by Target and Power. Twelve starting words give 4 × 3 × 3 × 2 = 72 spells before combination rules. Word order is fixed for spoken casts; runes are drawn one after another and read in the same order.

| Slot | Required | Starter words (meaning) |
|---|---|---|
| Element | Yes | Ignis (fire), Aqua (water), Ventus (wind), Lux (light) |
| Form | Yes | Sphaera (orb, projectile), Murus (wall, ward), Unda (wave, cone) |
| Target | No | Ad Hostem (at the enemy), In Me (on self), Circum (all around) |
| Power | No | Parva (lesser, ×0.5 cost), Magna (great, ×3 cost) |

Interaction rules (Magicka-style):

- Fusion: two elements in one cast create a third. Aqua + Ignis gives Vapor (steam); Aqua + Ventus gives Glacies (ice). Fusion spells are secret until found.
- Opposition: opposed elements cancel. Lux and Umbra cancel; Ignis cast into an Aqua ward fizzles.
- Affinity: each enemy has lore stating what feeds it and what unmakes it. Reading the lore is the strategy.
- Unknown words fizzle and cost half their mana. Partially known words cast at a reduced grade.

Potency: `P = B_form × M_power × Q(g) × (1 + Σ perks) × A_target`

- B is the form's base value, M the Power multiplier, A the target's affinity (0 immune, 1 neutral, 2 weak).
- Q(g) is 0 below a grade of 60, rises linearly from 0.6 at 60 to 1.0 at 89, and is 1.25 (critical) at 90 or above.
- Mana cost depends only on the words used, never on the grade. A sloppy Magna is expensive and weak, which is the lesson.

## Classes

Every player can cast in all three modes. A class sets which mode is strongest, which stat drives it and which perk tree it unlocks. A second class unlocks at level 10.

| Class | Primary mode | Primary stat (real measure) | Signature mechanic | Capstone perk (proposed) |
|---|---|---|---|---|
| Runesmith | Rune tracing | Precision: rolling average of rune grades | Inscriptions: a rune traced before a fight is stored and released later at its traced grade | Glyph chains: three runes traced without lifting the finger cast as one spell |
| Cantor | Spoken incantation | Clarity: rolling average of phoneme accuracy | Chorus: a spell repeated with rising clarity stacks potency | True Names: a sealed enemy can only be beaten by speaking its name |
| Wandwright | Phone-as-wand gestures | Flourish: speed and smoothness of gestures | Momentum: chained gestures within 2 s keep a combo multiplier | Signature Sigil: the player records a gesture that becomes their own spell |
| Warden | Real-world rituals | Devotion: practice streak plus rituals done | Wards: a ritual done at the right real time (dawn, dusk, outdoors) grants a buff for the next day | Leyline: places the player visits often become stored power |

- Stats come only from measurement; the character sheet is an honest progress report.
- Balance: each class gets the same total potency budget, so mode choice is preference, not optimal play.
- Accessibility: a player who cannot speak, trace or gesture comfortably picks a class whose primary mode suits them and keeps full progression.

## RPG layer

The player is an apprentice of a fallen order, rebuilding the Ember Archive one chapter at a time.

Story and quests:

- Books of 5–6 chapters, each of 3–5 scenes and 10–20 minutes of play. Book I is The Ember Archive, with the mentor Maren and a mystery about why the order fell.
- Choices are casts: each scene offers a known spell, an improvised spell or a non-magical option. Improvised spells that fit the scene's rules open alternate branches.
- Quest types: main chapters; side quests from Archive residents; riddle quests solved by an untaught fusion; trials that test a fault the player keeps making.
- Gates: later chapters need a stat level (Precision 85), a known rune (Glacies) or a found true name.

Encounters:

- Turn-based by default, no timing pressure, so the grade reflects form, not panic.
- Lore is the strategy: affinities, a telegraphed next move, sometimes a ward only one element breaks.
- Duels (later): timed call-and-answer fights against rival mages.

Advancement:

- XP from casts, quests and rituals. Level-ups give spell slots, mana and a perk point.
- Mastery ranks per spell: Novice → Adept → Expert → Mastered, earned through Strong casts; each rank adds a bonus to that spell only.
- Perk trees per class: about 15 perks in three branches (Power, Control, Utility). Examples: Steady Hand (+5 grade tolerance on runes), Resonance (+10% potency on a second consecutive Strong cast), Thrift (−20% mana on Parva spells).
- Titles and lore unlocks for milestones, such as the Unlit until the first Lux is mastered.

Sanctum building:

- The player's base, upgraded with reagents from encounters and rituals.
- Rooms add systems: Library (lore, riddle hints), Training Yard (drills for logged faults), Alchemy Bench (consumables), Observatory (Warden rituals), Forge (Conjuration later).
- Upgrades are visible. When smart bulbs or a speaker are added later, Sanctum rooms map to real devices.

Rituals (real-world quests):

- Three daily rituals, such as casting Lux within 15 minutes of local sunset, tracing 10 runes at 85 or better, or speaking an incantation outdoors.
- A weekly ritual feeds the Warden class and grants rare reagents.
- Streaks raise Devotion; a missed day costs nothing. Rituals reward practice and never punish absence.

## Technical architecture

A TypeScript PWA in which input capture, grading and the rules engine all run on the phone. Only the AI narrator needs a network connection. Three inputs feed three graders and one casting engine, under a game layer.

- The casting engine sits at the centre and never sees story state, keeping outcomes deterministic and the engine reusable by Pantheon.
- App shell: TypeScript, a component UI framework, canvas or WebGL for effects. Installable PWA with a service worker for offline play.
- Models: the phoneme model loads once through Transformers.js (WebGPU where available, WASM otherwise) in a Web Worker.
- Content as data: runes, words, enemies, chapters and perks are JSON files.
- Narrator proxy: a small serverless function holds the model key. If it is unavailable, the game falls back to authored text.

## Relationship to Pantheon

- Shared: the narrator pattern (authored beats plus AI narration within limits), the world-bible format and the save model for story state.
- Not shared: grading, the spell grammar, classes and the Sanctum.
- Keeping the merge open: the casting engine is a standalone module. It takes a cast, returns `{spell, grade, faults, potency}` and knows nothing about story.
- Merge test: if both projects reach a playable state, a one-chapter crossover inside Pantheon's world shows whether real casting suits it.

## Scope and roadmap

The first target is a vertical slice: one chapter, one enemy and one class, touch only. It proves graded casting is fun before anything else is built. The roadmap has 5 phases and 4 quality gates; phases are gated by quality, not date, and hardware comes last.

Vertical slice contents:

- The Prologue: 3 scenes ending in the Ash Wraith encounter.
- Runes Ignis, Aqua and Lux, the Sphaera and Unda forms, and Magna.
- Mentor v1 with replay overlay and one-fault feedback.
- Mage sheet with Precision, a basic XP curve and mastery ranks.
- One daily ritual, such as Lux at dusk.

Out of the slice: voice, wand, Sanctum building, perk trees, the narrator and any hardware.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Phoneme model misreads accented or quiet speech | Fair casts graded as failures | Closed vocabulary; per-player calibration from 3 samples per word; a tolerance perk; mentor flags microphone and noise problems separately from skill |
| Phoneme model too slow or large on older phones | Delay between speaking and effect | Quantised model, WASM fallback, cached after first load; tap-to-cast rune mode always available |
| iOS motion permission friction | Wand mode feels broken | A "Ready wand" button per session; clear prompt copy; wand optional in the first chapter |
| Grading feels arbitrary | Trust in the core loop lost | Deterministic detectors; replay overlay shows the evidence; one fault per cast |
| Narrator drifts from rules | Inconsistent magic | Rules engine decides every outcome; narrator receives the result as fixed input |
| Scope creep across classes and Sanctum | Nothing ships | Vertical slice first |
| Casting aloud in public | Player avoids voice | Rune and wand modes are silent; Cantor quests never require voice in a timed, public setting |

Safety note for later hardware: a spell may only send commands from a fixed allowlist of devices and value ranges. Heat, flame and mains-switched loads are never addressable by spells. Any physical effect passes a hardware interlock with a physical kill switch. The AI narrator never has device access.

## Success criteria

- Rune recognition picks the intended rune in at least 95% of deliberate casts across the four starter runes.
- Voice recognition picks the intended word in at least 90% of deliberate casts after calibration.
- Average rune grade rises by 10 points or more over the first week of daily play.
- The mentor's named fault matches the player's own judgement in most reviewed casts.
- The player wants to replay the Prologue fight with a different class.

## Open questions

- Art direction for scenes: illustrated stills, animated vector, or text-forward with effects only.
- Whether the narrator runs on a hosted model (needs a small server for the key) or on-device.
- How many chapters make Book I: 5 or 6.

## Next steps (from the pitch)

- Write the Prologue script: 3 scenes, the Ash Wraith, the runes Ignis, Aqua and Lux, and Maren's voice.
- Draw the four starter rune templates and record the reference phonemes for 12 words.
- Prototype the rune grader with segment-level fault detection on a phone.
- Benchmark the in-browser phoneme model on the oldest target phone.
- Build the rules engine and the potency formula as a tested standalone module.

## Sources cited in the pitch

$Q Super-Quick Recognizer (UW ACE Lab); $Q paper (MobileHCI 2018); $P Point-Cloud Recognizer; Microsoft Pronunciation Assessment transparency note; Speako phoneme recognizer (wav2vec2, Transformers.js); wav2vec2-espeak-ctc ONNX export; Transformers.js on WebGPU; MDN DeviceMotionEvent.requestPermission(); uWave accelerometer gesture recognition (DTW); In Verbis Virtus, Mage Arena and Magicka (genre references); Habitica.
