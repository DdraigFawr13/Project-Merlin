# Spell grammar and grading ideas

Status: **Chosen, not built.** Morgan picked every recommendation on form round `questions-spell-grammar-1` (2026-12-06): model B with D, grammar mistakes as faults, the weakest rune counts more, marks on the ink. The decision is D-020; numbers and new glyphs stay Proposed until built and tuned on play.

Date: 2026-12-06. Asked by Morgan in the project chat:

- "How would a combined [Ignis] and shape work? ... element or effect, shape or type of spell, then any modifiers."
- "Maybe runes can be a little different? Or maybe all of the casting methods use that same functionality, it's just they use different runes or shapes."
- "Harsher grading might benefit things, and clearer reasons, maybe even shown on the spell itself, why it lost points."

Pictures are SVG mock-ups in `docs/ideas/spell-grammar/`, drawn from the real glyph points in `src/data/runes.json` in the Starlit Vellum colours (D-018). New glyphs here are our own designs in the spirit of rune circles; none is copied from Witch Hat Atelier (SAFE-05, D-017).

## What exists today

- The engine already has the grammar Morgan describes: Element, then Form, then optional Target, then optional Power, each at most once, in that order (`src/engine/casting/cast.ts`, `parseSpell`). Words out of order, a repeated slot, or a missing element or form make a grammar fizzle.
- Words in the slice: Ignis, Aqua, Lux (element); Sphaera, Unda (form); Magna (power) (`src/data/words.json`). CONCEPT "Spell grammar" also lists Ventus, Murus, Ad Hostem, In Me, Circum and Parva, not built yet.
- Potency `P = B_form × M_power × Q(g) × (1 + Σ perks) × A_target`; mana depends only on the words; the cast's grade is the mean of the word grades (D-010, assumed).
- Casting is rune by rune, each in a ring the game draws. After the cast the spell is shown as one circle: the first rune in the middle, the rest as small seals on the rim (D-017, `src/ui/SpellSeal.svelte`).
- The engine never sees how a word was cast. It takes graded words, so a voice or wand grader can feed it the same way (AGENTS.md, CONCEPT "Technical architecture").

## Four models

Every model keeps the potency formula, mana from words only, and one fault named by Maren per cast. They differ in how the circle is drawn and what a grammar mistake means.

### A. Seal in order (closest to today)

![Model A](spell-grammar/model-a.svg)

- **Drawing:** each rune traced full size on the pad, one after another: element, form, then modifiers.
- **Placement:** the first rune goes to the middle of the spell circle; each later rune lands as a seal on the rim as soon as it is read, so the circle builds up while you cast.
- **Grammar faults:** wrong order or a missing element or form is a grammar fizzle, as now.
- **Potency and mana:** unchanged.
- **Cost to build:** small. The live build-up is UI only.
- **Weakness:** the circle is decoration. The form rune is just another glyph, so "fire in an orb" does not look like fire in an orb.

### B. Heart and vessel (recommended)

![Model B steps](spell-grammar/model-b.svg)

- **Drawing:** 1, the **heart**: the element rune, traced in the middle inside a faint guide circle. 2, the **vessel**: the form, traced as the ring around the heart. 3, **marks**: each modifier traced big over the pad, then it shrinks into its notch on the vessel (power at 12 o'clock, target at 3, a second modifier at 9).
- **The form is the ring.** Sphaera is a full circle, Unda an open arc like a wave crest, Murus a diamond ward. So Ignis Sphaera is literally fire inside an orb, and changing the form changes the outline of the whole spell.

![One heart, three vessels](spell-grammar/model-b-vessels.svg)

- **Grammar faults** (graded, the spell still casts unless noted; costs are proposed and would be tuned on play):
  - Vessel or marks before the heart: `order` fault, 20 points, the same as a stroke out of order.
  - Heart drawn off-centre, touching the vessel: `heart-off-centre`, up to 10 points.
  - Vessel left open (a gap over 10% of its length) on Sphaera or Murus: `vessel-open`, up to 15 points; Unda is open by design.
  - No heart or no vessel: grammar fizzle, as now.
  - Two hearts: fusion (Aqua + Ignis gives Vapor, CONCEPT), held for a later phase; until then a grammar fizzle.
- **Potency and mana:** formula unchanged. The vessel is graded like any rune (shape, direction, wobble), so a lumpy orb lowers the grade.
- **Reading:** still one rune at a time. The pad moves through three stages (heart, vessel, marks), so the recogniser only ever compares one glyph against the runes allowed at that stage. That keeps today's reader and makes misreads rarer.
- **Cost to build:** medium. New vessel glyphs for Unda and Murus, a staged pad, and the spell circle drawn from the player's own vessel. It changes D-017's "the player traces only the glyph" for forms: the player now traces the ring for the form.
- **Weakness:** a Sphaera vessel is the same circle the game draws today, so the game ring has to go faint or the two blur. Big closed rings are easy to trace on a phone, but the Murus diamond's corners need testing on real play.

Example spells:

![Example spells](spell-grammar/model-b-examples.svg)

| Spell | Heart | Vessel | Marks | Meaning |
|---|---|---|---|---|
| Ignis Sphaera Magna | Ignis | Sphaera (circle) | Magna at 12 | great fire orb |
| Aqua Murus In Me | Aqua | Murus (diamond) | In Me at 3 | water ward on self |
| Lux Unda Parva | Lux | Unda (arc) | Parva at 12 | small wave of light |
| Aqua Ignis Sphaera | Aqua + Ignis | Sphaera | none | steam orb (fusion, later) |

Proposed new glyphs (stroke order numbered; own designs, not built):

![New glyphs](spell-grammar/new-glyphs.svg)

### C. Placed runes (free circle)

![Model C](spell-grammar/model-c.svg)

- **Drawing:** one big circle; you draw runes anywhere in it, in any order. Where a rune sits decides its role: centre is the element, top is the form, lower left is power, lower right is target.
- **Grammar faults:** a rune in the wrong place takes the wrong role (a different spell or a fizzle). Order does not matter.
- **Cost to build:** large. The reader must split one drawing into runes before reading any, which is not built or tested. Rim runes are about 1 cm on a 390 px phone, too small to grade fairly.
- **Weakness:** the most like a manga spell circle and the hardest to play on a phone. A fair version would need a tablet or a zoom step.

### D. One grammar, three alphabets (Morgan's idea; combines with A, B or C)

![Model D](spell-grammar/model-d.svg)

- Every casting method in the pitch uses the same grammar: element, form, modifiers, same order, same faults, same potency and mana. Each method has its own alphabet for the parts: runes to trace, words to speak (Cantor), motions to swing (Wandwright).
- The engine is already built this way: graders hand it graded words, and it never sees how they were made. So D costs nothing now; it is a rule for later phases.
- It fits B especially well: a wand's form is a big motion (a full circle for Sphaera, a sweep for Unda, a push for Murus), the same outline the vessel has on the pad.
- Later idea, not proposed now: mixed casts (trace the heart, speak the modifier) for the second class at level 10.

## Recommendation

**B, Heart and vessel, with D as the rule for every casting method.** It answers "how would Ignis and a shape work" with a picture: the shape holds the element. It keeps the reader reading one rune at a time, it makes grammar mistakes teachable faults instead of silent fizzles, and its forms map straight onto wand motions. A is the safe fallback if B's vessels trace badly on the phone; C should wait for a bigger screen.

## Harsher grading and clearer reasons

### Harsher: the weakest rune counts more

![Weakest rune counts more](spell-grammar/grade-worst.svg)

- Today a spell's grade is the mean of its runes, so one sloppy rune hides behind two good ones (92, 88, 61 makes 80, Sound).
- Idea: the spell's grade is half the mean and half the weakest rune (same cast: 71, Weak), and Strong needs every rune at 90 or more.
- Other options: raise the bands (fizzle below 65, Weak 65 to 79, Sound 80 to 91, Strong 92 and up), or raise the per-fault costs again. Raising costs repeats what D-015 and D-019 already did twice; the weakest-rune rule targets the case the mean hides.
- Numbers are proposed; tune them on Morgan's real play, not built traces (VER-07).

### Clearer reasons, shown on the spell

![Three ways to show lost points](spell-grammar/reasons.svg)

1. **Marks on your ink (recommended):** after a cast your own trace stays over the ideal; each stroke that lost points is lit in the warning colour with a small "−14" badge. The largest one pulses, and Maren names it as now. Tap any badge for its line. Built on data the grader already returns (fault code, cost and stroke index, `src/engine/runes/grade.ts`).
2. **Cracks in the circle:** each fault cracks the spell circle near the rune it came from; crack length shows the points lost. Beautiful and in-world, but you cannot read which stroke it was.
3. **A points list:** under the circle, every rune with its grade and each fault with its cost. Clear but plain; CONCEPT already plans it one tap away.

Recommended: 1, with 3 one tap away. 2 can be added later as the ring's look on a cracked cast (D-017 already cracks it on a fizzle).

## Morgan's answers

Round `questions-spell-grammar-1`, 2026-12-06: B heart and vessel; Yes to one grammar for every method; grammar mistakes lose points; the weakest rune counts more and Strong needs every rune at 90+; marks on the ink with a points list one tap away. Recorded as D-020.
