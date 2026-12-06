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
