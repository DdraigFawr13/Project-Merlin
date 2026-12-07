<script lang="ts">
  // Maren's welcome (P5.S3b, D-023): three cards before the Prologue on first launch, each with
  // Next and Skip. Text is data in src/data/welcome.json; finishing or skipping marks it seen.
  import welcome from '../data/welcome.json';
  import ScreenHeader from './ScreenHeader.svelte';
  import { settings } from './settings.svelte.ts';

  let { onback, ondone = onback }: { onback: () => void; ondone?: () => void } = $props();

  const cards = welcome.cards;
  let i = $state(0);
  const last = $derived(i === cards.length - 1);

  function finish() {
    settings.set('welcomed', true);
    ondone();
  }
</script>

<main class="screen">
  <ScreenHeader {onback} title={cards[i].title} where="Maren · {i + 1} of {cards.length}" />
  {#key i}
    <p class="card motion"><span class="who">Maren:</span> {cards[i].text}</p>
  {/key}
  <div class="dots" aria-hidden="true">
    {#each cards as _, k (k)}<span class="dot" class:on={k === i}></span>{/each}
  </div>
  <div class="actions">
    <button type="button" class="skip" onclick={finish}>Skip</button>
    {#if last}
      <button type="button" class="primary" onclick={finish}>Begin</button>
    {:else}
      <button type="button" class="primary" onclick={() => i++}>Next</button>
    {/if}
  </div>
</main>

<style>
  .card {
    margin: 8px 0 0;
    padding: 18px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: linear-gradient(180deg, var(--surface), var(--bg));
    font: 20px/1.5 var(--serif);
    animation: screen-in 0.22s ease-out both;
  }
  .who {
    color: var(--accent);
  }
  .dots {
    display: flex;
    gap: 8px;
    justify-content: center;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid var(--ring);
  }
  .dot.on {
    background: var(--accent);
  }
  .actions {
    display: flex;
    gap: 10px;
    margin-top: auto;
  }
  button {
    flex: 1;
    min-height: 52px;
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
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
  .skip {
    flex: 0 0 auto;
    padding: 0 20px;
    color: var(--muted);
  }
</style>
