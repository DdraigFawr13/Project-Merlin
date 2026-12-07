<script lang="ts">
  // The Training yard (P5.S2, D-023): Practice runes, voice and wand behind one method switch.
  // Each method's screen loads on first pick, so the voice and wand readers stay out of the way
  // until they are wanted.
  import type { Component } from 'svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let { onback }: { onback: () => void } = $props();

  const methods = [
    { id: 'runes', label: 'Runes', open: () => import('./Practice.svelte') },
    { id: 'voice', label: 'Voice', open: () => import('./PracticeVoice.svelte') },
    { id: 'wand', label: 'Wand', open: () => import('./PracticeWand.svelte') },
  ] as const;
  type MethodId = (typeof methods)[number]['id'];

  let picked: MethodId = $state('runes');
  let View: Component | null = $state(null);
  let loading = 0;
  async function pick(id: MethodId) {
    picked = id;
    const mine = ++loading;
    const m = methods.find((x) => x.id === id)!;
    const view = (await m.open()).default as Component;
    if (mine === loading) View = view;
  }
  pick('runes');
</script>

<main class="screen">
  <ScreenHeader {onback} title="Training yard" />

  <div class="methods" role="tablist" aria-label="Way of casting">
    {#each methods as m (m.id)}
      <button
        type="button"
        role="tab"
        aria-selected={picked === m.id}
        class:on={picked === m.id}
        onclick={() => pick(m.id)}
      >
        {m.label}
      </button>
    {/each}
  </div>

  {#key View}
    {#if View}<div class="view" role="tabpanel"><View /></div>{/if}
  {/key}
</main>

<style>
  .methods {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    padding: 4px;
    gap: 4px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface);
  }
  .methods button {
    min-height: 44px;
    border: 1px solid transparent;
    border-radius: 9px;
    background: none;
    color: var(--muted);
    font: 600 16px var(--sans);
  }
  .methods button.on {
    border-color: var(--accent);
    background: var(--accent-deep);
    color: var(--accent);
  }
  .methods button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>
