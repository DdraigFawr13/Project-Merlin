# The tower: depth plan (P6)

- **Status:** Approved direction (Morgan's round `questions-tower-1`, 2026-12-07, D-024). Numbers, names and lines are proposed defaults; new names and Maren's lines go to Morgan to change before they ship.

## Goal

Give the game a home and a reason to come back each day: the Ember Archive as a tower you rebuild room by room with what you earn by casting well.

## Slices

Each slice is one PR, merged when checks pass. Content (names, Maren's lines, chore text) is drafted and sent to Morgan; a slice whose text Morgan has not seen ships with its text marked draft in the data.

1. **P6.S1 Tower screen and Library.** Title hub entry "The tower". A drawn picture of the Archive (SVG in code, Starlit Vellum colours), rooms dark until rebuilt, the Library lit. Tapping a room opens it; locked rooms show what they will hold and their ember dust cost. The Library holds the spell book: every known word with its rune, and every spell you have cast with its mastery rank and best grade. Save version 2 adds `tower: { dust, rooms }` with an upgrade from version 1 (GAME-05). Rooms and costs are data (`src/data/tower.json`, GAME-04).
2. **P6.S2 Ventus.** A new element word, Ventus (wind), with its own glyph (our design), taught in the Library by Maren as a short lesson: watch, trace three times, then it is known. Voice and wand get Ventus only when their samples join scenes.
3. **P6.S3 Daily chores and ember dust.** Three chores a day, rolled from the date with a seeded generator. A chore is a short casting task with a goal ("Light the three braziers: Lux, any vessel, Sound or better"). Reward: XP by band and ember dust, more for a better grade. Spend dust to rebuild the next room. Any casting method can be used where its sample supports the words.
4. **P6.S4 Creature chores (built).** Sometimes one of the three chores is a small creature, fought with the Prologue's turn rules in two or three turns. Needs at least one new small creature (drafted for Morgan).
5. **Later, in order:** Hearth hall and Observatory rooms (dusk becomes the Observatory chore); fusions as found secrets (Vapor, Glacies); equipment from quests (wand, ring, robe); town errands as chores; the Prologue rewritten to end at the tower (sent to Morgan first); Chapter 1.

## Rules kept

- The casting engine never sees tower state. Rewards are computed from the cast's band after the engine returns (GAME-02).
- Equipment never changes a grade or a stat on the sheet (D-024).
- Chores are seeded from the date; the engine never reads the clock (GAME-01). Tests use one determinism test.
- First-load budget stays under 25 KB gzip: the tower screen loads lazily from the title.

## What Morgan tries

- Open The tower, see the Archive with the Library lit, open the spell book.
- Learn Ventus in the Library and cast it in a chore.
- Do today's three chores, earn ember dust, rebuild the Hearth hall.
