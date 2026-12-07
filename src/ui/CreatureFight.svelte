<script lang="ts">
  import { untrack } from 'svelte';
  // A creature chore (P6.S4, D-024): the Prologue's turn rules against a small creature. Every
  // outcome comes from fightTurn and winCreature (src/game); this screen only shows them (GAME-02).
  import { defaultLexicon } from '../engine/casting/index.ts';
  import type { Spell } from '../engine/casting/index.ts';
  import { choreRules, doneOn, fightFor } from '../game/chores.ts';
  import type { Chore, Creature } from '../game/chores.ts';
  import { castContext, fightTurn, nextMove, startFight } from '../game/prologue.ts';
  import type { FightState, SpellOutcome } from '../game/prologue.ts';
  import { masteryBonus } from '../game/progress.ts';
  import { isKnown } from '../game/tower.ts';
  import CastPad from './CastPad.svelte';
  import GradeCount from './GradeCount.svelte';
  import SpellSeal from './SpellSeal.svelte';
  import { sheet } from './sheet.svelte.ts';

  let { chore, creature, ondone }: { chore: Chore; creature: Creature; ondone: () => void } = $props();

  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;
  const knows = {
    known: [...defaultLexicon.words.keys()].filter((w) => isKnown(sheet.tower, w)),
    partlyKnown: [],
  };
  const data = $derived(fightFor(creature));
  const ctx = $derived(castContext(knows, creature.enemy.affinity));
  const bonusFor = (spell: Spell) => masteryBonus(sheet.progress, spell);
  const doneToday = $derived(doneOn(sheet.tower, sheet.today()).includes(chore.id));

  // The fight starts once, from the creature this screen opened with.
  let fight: FightState = $state.raw(startFight(untrack(() => fightFor(creature))));
  let outcome: SpellOutcome | null = $state.raw(null);
  let paid = $state<number | null>(null);
  /** Bumped to clear the pad after each turn. */
  let turns = $state(0);
  const move = $derived(nextMove(fight, data));

  function oncast(o: SpellOutcome) {
    outcome = o;
    const before = fight.turn;
    fight = fightTurn(fight, { kind: 'cast', result: o.result }, data);
    // A spell refused for want of mana was never cast, so it does not count on the sheet.
    if (fight.turn !== before) sheet.cast(o.result, o.runeGrades);
    if (fight.outcome === 'won') paid = sheet.creatureWon(chore, o.result.band).dust;
    turns += 1;
  }
  function breathe() {
    outcome = null;
    fight = fightTurn(fight, { kind: 'breath' }, data);
    turns += 1;
  }
  function again() {
    outcome = null;
    fight = startFight(data);
    turns += 1;
  }
</script>

<section class="creature" aria-label="Creature chore">
  <p class="text">{chore.text}</p>

  {#if doneToday && fight.outcome !== 'won'}
    <p class="line">{choreRules.lines.already}</p>
    <button type="button" class="primary" onclick={ondone}>Back to the tower</button>
  {:else}
    <section class="lore" aria-label="Lore">
      <h2>{creature.enemy.name}</h2>
      <ul>
        {#each creature.enemy.lore as l, i (i)}<li>{l}</li>{/each}
      </ul>
    </section>

    <section class="bars" aria-label="Fight status">
      <p>You <strong>{fight.hp}</strong> / {data.player.hp} life</p>
      <p>Mana <strong>{fight.mana}</strong> / {data.player.mana}</p>
      <p>{creature.enemy.name} <strong>{fight.enemyHp}</strong> / {creature.enemy.hp}</p>
    </section>

    {#if outcome}
      <section class="verdict" aria-live="polite">
        {#if outcome.result.band !== 'fizzle'}
          <SpellSeal
            words={outcome.words}
            band={outcome.result.band}
            ink={outcome.ink}
            label="Your spell in its ring"
          />
        {/if}
        <p class="grade">
          <span class="name">{outcome.result.spell?.name ?? 'No spell'}</span>
          <span class="num">
            {#key outcome}<GradeCount grade={outcome.result.grade} band={outcome.result.band} />{/key}
          </span>
          <span class="band {outcome.result.band}">{bandLabel[outcome.result.band]}</span>
        </p>
        <p class="line"><span class="who">Maren:</span> {outcome.line.text}</p>
      </section>
    {/if}
    {#if fight.log.length > 0}
      <ul class="log" aria-live="polite">
        {#each fight.log as l, i (i)}<li>{l}</li>{/each}
      </ul>
    {/if}

    {#if fight.outcome === 'won'}
      <p class="line"><span class="who">Maren:</span> {creature.after}</p>
      {#if paid !== null}<p class="line done">Done. +{paid} ember dust.</p>{/if}
      <button type="button" class="primary" onclick={ondone}>Back to the tower</button>
    {:else if fight.outcome === 'lost'}
      <p class="line">It drives you back up the stair. Catch your breath and go down again.</p>
      <button type="button" class="primary" onclick={again}>Face it again</button>
    {:else}
      <p class="tell"><strong>{move.name}:</strong> {move.tell}</p>
      {#key turns}<CastPad {ctx} {knows} {bonusFor} {oncast} />{/key}
      <button type="button" class="quiet" onclick={breathe}>{data.fightText.breathLabel}</button>
    {/if}
  {/if}
</section>

<style>
  .creature {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  p {
    margin: 0;
  }
  h2 {
    margin: 0 0 4px;
    font: 600 20px var(--serif);
    color: var(--accent);
  }
  .text,
  .line {
    font: 18px/1.45 var(--serif);
  }
  .tell {
    padding: 10px 12px;
    border-left: 3px solid var(--accent);
    background: var(--surface);
    border-radius: 0 10px 10px 0;
  }
  .lore {
    padding: 12px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: linear-gradient(180deg, var(--surface), var(--bg));
  }
  .lore ul,
  .log {
    margin: 0;
    padding-left: 18px;
  }
  .lore li {
    color: var(--muted);
    line-height: 1.4;
  }
  .log li {
    line-height: 1.4;
  }
  .bars {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    font-size: 14px;
    color: var(--muted);
  }
  .bars p {
    padding: 6px 8px;
    border: 1px solid var(--line);
    border-radius: 8px;
  }
  .bars strong {
    color: var(--text);
    font-size: 18px;
  }
  .verdict {
    display: grid;
    gap: 8px;
    justify-items: start;
  }
  .grade {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
  .grade .name {
    font: 600 22px var(--serif);
  }
  .grade .num {
    font: 600 22px var(--sans);
    font-variant-numeric: tabular-nums;
  }
  .band {
    font-size: 14px;
    padding: 2px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
  }
  .band.strong {
    color: var(--good);
    border-color: var(--good-line);
  }
  .band.weak {
    color: var(--warn);
    border-color: var(--warn-line);
  }
  .band.fizzle {
    color: var(--accent);
    border-color: var(--accent-deep);
  }
  .who {
    color: var(--accent);
  }
  .done {
    color: var(--good);
  }
  button {
    min-height: 52px;
    border-radius: 10px;
    border: 1px solid var(--accent);
    background: var(--accent-deep);
    color: var(--text);
    font: 600 16px var(--sans);
  }
  .quiet {
    border-color: var(--line);
    background: none;
    color: var(--muted);
    font-weight: 400;
  }
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>
