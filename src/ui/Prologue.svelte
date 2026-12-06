<script lang="ts">
  // The Prologue (P1.S5): three text-forward scenes, then the Ash Wraith. Every outcome comes
  // from src/game/prologue.ts; this screen shows scenes, results and Maren's line (GAME-02).
  import {
    castContext,
    fightTurn,
    knowledgeAt,
    nextMove,
    prologue,
    sceneCastSucceeds,
    startFight,
  } from '../game/prologue.ts';
  import type { FightState, SpellOutcome } from '../game/prologue.ts';
  import CastPad from './CastPad.svelte';
  import SpellSeal from './SpellSeal.svelte';
  import ReplayView from './Replay.svelte';
  import { masteryBonus } from '../game/progress.ts';
  import type { Spell } from '../engine/casting/index.ts';
  import { sheet } from './sheet.svelte.ts';

  let { onback }: { onback: () => void } = $props();

  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;

  let index = $state(0);
  /** The last spell, shown until the player moves on. */
  let outcome: SpellOutcome | null = $state.raw(null);
  /** Text after the scene's step: success, retry or the other way. */
  let after: string[] = $state.raw([]);
  let passed = $state(false);
  let fight: FightState = $state.raw(startFight());
  let top: HTMLElement | undefined = $state();

  const scene = $derived(prologue.scenes[index]);
  const knows = $derived(knowledgeAt(prologue, index));
  const isFight = $derived(scene.step.kind === 'fight');
  const ctx = $derived(castContext(knows, isFight ? prologue.enemy.affinity : undefined));
  const move = $derived(nextMove(fight));

  function onSceneCast(o: SpellOutcome) {
    if (scene.step.kind !== 'cast') return;
    outcome = o;
    sheet.cast(o.result, o.runeGrades);
    passed = sceneCastSucceeds(scene.step, o.result);
    if (passed) sheet.quest(`prologue:${scene.id}`);
    after = passed ? scene.step.success : [scene.step.retry];
  }
  function otherWay() {
    if (scene.step.kind !== 'cast') return;
    outcome = null;
    passed = true;
    sheet.quest(`prologue:${scene.id}`);
    after = scene.step.other.text;
  }
  function onFightCast(o: SpellOutcome) {
    outcome = o;
    const before = fight.turn;
    fight = fightTurn(fight, { kind: 'cast', result: o.result });
    // A spell refused for want of mana was never cast, so it does not count on the sheet.
    if (fight.turn !== before) sheet.cast(o.result, o.runeGrades);
    if (fight.outcome === 'won') sheet.quest(`prologue:${scene.id}`);
  }
  const bonusFor = (spell: Spell) => masteryBonus(sheet.progress, spell);
  function breathe() {
    outcome = null;
    fight = fightTurn(fight, { kind: 'breath' });
  }
  function again() {
    outcome = null;
    after = [];
  }
  function nextScene() {
    index += 1;
    outcome = null;
    after = [];
    passed = false;
    fight = startFight();
    top?.scrollIntoView();
  }
  function retryFight() {
    outcome = null;
    fight = startFight();
  }
</script>

{#snippet spellResult(o: SpellOutcome)}
  <section class="verdict" aria-live="polite">
    <SpellSeal
      words={o.words}
      band={o.result.band}
      label="{o.result.spell?.name ?? 'The spell'} as one circle, {bandLabel[o.result.band]}"
    />
    <p class="grade">
      <span class="name">{o.result.spell?.name ?? 'No spell'}</span>
      <span class="num">{o.result.grade}</span>
      <span class="band {o.result.band}">{bandLabel[o.result.band]}</span>
    </p>
    <p class="line"><span class="who">Maren:</span> {o.line.text}</p>
    <div class="replay"><ReplayView replay={o.replay} /></div>
    <details>
      <summary>Every fault ({o.result.faults.length}), mana and potency</summary>
      {#if o.result.faults.length > 0}
        <ul>
          {#each o.result.faults as f, i (i)}
            <li>
              {f.word}: <code>{f.code}</code>{#if f.segment !== undefined}, stroke {f.segment + 1}{/if}
              <span class="cost">−{f.cost}</span>
            </li>
          {/each}
        </ul>
      {/if}
      <p class="small">Mana {o.result.mana} · potency {o.result.potency.toFixed(1)}</p>
    </details>
  </section>
{/snippet}

<main bind:this={top}>
  <header>
    <button type="button" class="back" onclick={onback} aria-label="Back to the title screen">‹ Back</button>
    <p class="where">Prologue · {index + 1} of {prologue.scenes.length}</p>
  </header>

  <h1>{scene.title}</h1>
  {#each scene.text as para, i (i)}<p class="story">{para}</p>{/each}

  {#if scene.step.kind === 'cast'}
    {#if outcome}{@render spellResult(outcome)}{/if}
    {#each after as para, i (i)}<p class="story">{para}</p>{/each}
    {#if passed}
      <button type="button" class="primary wide" onclick={nextScene}>Continue</button>
    {:else if after.length > 0}
      <button type="button" class="primary wide" onclick={again}>Try again</button>
    {:else}
      <p class="prompt">{scene.step.prompt}</p>
      <CastPad {ctx} {knows} {bonusFor} oncast={onSceneCast} />
      <button type="button" class="quiet wide" onclick={otherWay}>{scene.step.other.label}</button>
    {/if}
  {:else}
    <section class="lore" aria-label="Lore">
      <h2>{prologue.enemy.name}</h2>
      <ul>
        {#each prologue.enemy.lore as l, i (i)}<li>{l}</li>{/each}
      </ul>
    </section>

    <section class="bars" aria-label="Fight status">
      <p>You <strong>{fight.hp}</strong> / {prologue.player.hp} life</p>
      <p>Mana <strong>{fight.mana}</strong> / {prologue.player.mana}</p>
      <p>Wraith <strong>{fight.enemyHp}</strong> / {prologue.enemy.hp}</p>
    </section>

    {#if outcome}{@render spellResult(outcome)}{/if}
    {#if fight.log.length > 0}
      <ul class="log" aria-live="polite">
        {#each fight.log as l, i (i)}<li>{l}</li>{/each}
      </ul>
    {/if}

    {#if fight.outcome === 'won'}
      {#each prologue.victory as para, i (i)}<p class="story">{para}</p>{/each}
      <button type="button" class="primary wide" onclick={onback}>Back to the title</button>
    {:else if fight.outcome === 'lost'}
      {#each prologue.defeat as para, i (i)}<p class="story">{para}</p>{/each}
      <button type="button" class="primary wide" onclick={retryFight}>Face the Wraith again</button>
    {:else}
      <p class="tell"><strong>{move.name}:</strong> {move.tell}</p>
      <CastPad {ctx} {knows} {bonusFor} oncast={onFightCast} />
      <button type="button" class="quiet wide" onclick={breathe}>{prologue.fightText.breathLabel}</button>
    {/if}
  {/if}
</main>

<style>
  main {
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
      max(24px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .where {
    margin: 0 0 0 auto;
    color: var(--muted);
    font-size: 14px;
  }
  h1 {
    margin: 4px 0 0;
    font: 600 30px/1.1 var(--serif);
  }
  h2 {
    margin: 0 0 4px;
    font: 600 20px var(--serif);
    color: var(--accent);
  }
  .story {
    margin: 0;
    font: 18px/1.55 var(--serif);
  }
  .prompt,
  .tell {
    margin: 4px 0 0;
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
  .bars {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    font-size: 14px;
    color: var(--muted);
  }
  .bars p {
    margin: 0;
    padding: 6px 8px;
    border: 1px solid var(--line);
    border-radius: 8px;
  }
  .bars strong {
    color: var(--text);
    font-size: 18px;
  }
  .log li {
    line-height: 1.4;
  }
  button {
    min-height: 44px;
    padding: 0 16px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--text);
    font: inherit;
  }
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .back {
    padding: 0 10px;
    border-color: transparent;
    background: none;
    color: var(--accent);
  }
  .wide {
    width: 100%;
    min-height: 52px;
  }
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
  .quiet {
    background: none;
    color: var(--muted);
  }
  .replay {
    max-width: 240px;
  }
  .verdict p {
    margin: 0 0 8px;
  }
  .grade {
    display: flex;
    flex-wrap: wrap;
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
  .line {
    font: 18px/1.45 var(--serif);
  }
  .who {
    color: var(--accent);
  }
  details {
    color: var(--muted);
    font-size: 15px;
  }
  summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
  }
  details ul {
    margin: 8px 0 0;
    padding-left: 18px;
  }
  .cost {
    float: right;
    font-variant-numeric: tabular-nums;
  }
  .small {
    margin-top: 6px;
    font-size: 13px;
  }
</style>
