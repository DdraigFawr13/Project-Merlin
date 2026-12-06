<script lang="ts">
  // P1.S1 app shell: the title screen. Each menu entry names the slice that brings it (spec first.md).
  // Screens load on first tap so the title screen stays inside the first-load budget (WEB-06).
  import type { Component } from 'svelte';

  const entries = [
    {
      label: 'Begin the Prologue',
      note: 'Three scenes and the Ash Wraith',
      slice: 'P1.S5',
      open: () => import('./ui/Prologue.svelte'),
    },
    {
      label: 'Practice runes',
      note: 'Trace a rune; Maren names one fault',
      slice: 'P1.S4',
      open: () => import('./ui/Practice.svelte'),
    },
    {
      label: 'Mage sheet',
      note: 'Precision, XP, mastery and Lux at dusk',
      slice: 'P1.S6',
      open: () => import('./ui/MageSheet.svelte'),
    },
  ];

  let Screen: Component<{ onback: () => void }> | null = $state(null);
  async function go(open: () => Promise<{ default: Component<{ onback: () => void }> }>) {
    Screen = (await open()).default;
  }

  let online = $state(navigator.onLine);
  $effect(() => {
    const up = () => (online = true);
    const down = () => (online = false);
    addEventListener('online', up);
    addEventListener('offline', down);
    return () => {
      removeEventListener('online', up);
      removeEventListener('offline', down);
    };
  });
</script>

{#if Screen}
  <Screen onback={() => (Screen = null)} />
{:else}
  <main>
    <div class="hearth" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <defs>
          <radialGradient id="g" cx="50%" cy="58%" r="50%">
            <stop offset="0" stop-color="#ffd08a" />
            <stop offset="0.35" stop-color="#f0832a" />
            <stop offset="0.75" stop-color="#7a2a10" stop-opacity="0.5" />
            <stop offset="1" stop-color="#14100d" stop-opacity="0" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="112" r="92" fill="url(#g)" />
        <circle
          cx="100"
          cy="100"
          r="62"
          fill="none"
          stroke="#efe3cc"
          stroke-opacity="0.25"
          stroke-width="1.5"
        />
        <circle
          cx="100"
          cy="100"
          r="74"
          fill="none"
          stroke="#efe3cc"
          stroke-opacity="0.12"
          stroke-width="1"
        />
        <path
          d="M100 58 C118 84 128 98 124 116 C121 132 110 142 100 142 C90 142 79 132 76 116 C72 98 82 84 100 58 Z"
          fill="#ffe2b0"
          opacity="0.9"
        />
        <path
          d="M100 94 C108 106 110 114 108 122 C106 130 94 130 92 122 C90 114 92 106 100 94 Z"
          fill="#fff6e4"
        />
      </svg>
    </div>

    <header>
      <h1>Magus</h1>
      <p class="kicker">Book I · The Ember Archive</p>
      <p class="lede">Every spell is really cast. Trace it well and the fire answers.</p>
    </header>

    <nav aria-label="Main menu">
      {#each entries as e (e.slice)}
        {#if e.open}
          <button type="button" onclick={() => go(e.open)}>
            <span class="label">{e.label}</span>
            <span class="note">{e.note}</span>
          </button>
        {:else}
          <button type="button" disabled aria-describedby="soon-{e.slice}">
            <span class="label">{e.label}</span>
            <span class="note">{e.note}</span>
            <span class="soon" id="soon-{e.slice}">Coming in {e.slice}</span>
          </button>
        {/if}
      {/each}
    </nav>

    <footer>
      <span class="dot" class:off={!online}></span>
      {online ? 'Online' : 'Offline'} · plays without a connection once installed
    </footer>
  </main>
{/if}

<style>
  main {
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: max(24px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right))
      max(20px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
    display: flex;
    flex-direction: column;
    gap: 20px;
    background: radial-gradient(120% 60% at 50% 18%, #2a1c12 0%, var(--night) 70%);
  }
  .hearth {
    width: min(58vw, 230px);
    margin: 8px auto 0;
    filter: drop-shadow(0 0 28px var(--glow));
  }
  .hearth svg {
    display: block;
    width: 100%;
    height: auto;
    animation: flicker 3.2s ease-in-out infinite;
  }
  @keyframes flicker {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.88;
      transform: scale(0.985);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hearth svg {
      animation: none;
    }
  }
  header {
    text-align: center;
  }
  .kicker {
    margin: 0;
    color: var(--ember);
    font: 600 14px var(--sans);
  }
  h1 {
    margin: 2px 0 6px;
    font: 600 44px/1.05 var(--serif);
    color: var(--parchment);
    text-shadow: 0 2px 18px rgba(240, 131, 42, 0.25);
  }
  .lede {
    margin: 0 auto;
    max-width: 30ch;
    color: var(--dim);
    font: 18px/1.4 var(--serif);
  }
  nav {
    display: grid;
    gap: 12px;
  }
  button {
    display: grid;
    gap: 2px;
    text-align: left;
    width: 100%;
    min-height: 64px;
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid var(--ash);
    background: linear-gradient(180deg, var(--soot), #191310);
    color: var(--parchment);
    font: inherit;
  }
  button:disabled {
    opacity: 0.78;
  }
  button:focus-visible {
    outline: 2px solid var(--ember);
    outline-offset: 2px;
  }
  .label {
    font: 600 19px/1.2 var(--serif);
  }
  .note {
    color: var(--dim);
    font-size: 15px;
  }
  .soon {
    color: var(--ember);
    font-size: 13px;
  }
  footer {
    margin-top: auto;
    text-align: center;
    color: var(--dim);
    font-size: 13px;
  }
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #6fbf73;
    margin-right: 6px;
  }
  .dot.off {
    background: var(--ember-deep);
  }
</style>
