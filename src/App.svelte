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
      label: 'Practice voice',
      note: 'Speak a spell; Maren hears every word',
      slice: 'P4.S1',
      open: () => import('./ui/PracticeVoice.svelte'),
    },
    {
      label: 'Practice wand',
      note: 'Swing the phone as a wand; Maren reads the motion',
      slice: 'P4.S2',
      open: () => import('./ui/PracticeWand.svelte'),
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
    <!-- The emblem: Ignis in its lit rune ring (D-017, D-018), drawn here so the title screen
         loads no rune data. The glyph is Ignis from src/data/runes.json, scaled 1.4 about the centre and drawn with smoothPath (P2.S4). -->
    <div class="hearth" aria-hidden="true">
      <svg viewBox="0 0 200 200" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="100" cy="100" r="86" class="halo" />
        <circle cx="100" cy="100" r="70" class="ring" stroke-width="2" />
        <circle cx="100" cy="100" r="61.6" class="ring" stroke-width="1" stroke-opacity="0.5" />
        <path
          class="ring"
          d="M100 38L100 30M131 47L135 39M153 69L161 65M162 100L170 100M153 131L161 135M131 153L135 161M100 162L100 170M69 153L65 161M47 131L39 135M38 100L30 100M47 69L39 65M69 47L65 39"
          stroke-width="1.2"
          stroke-opacity="0.8"
        />
        <path
          class="glyph"
          d="M156.0 93.6C155.8 95.4 155.6 100.9 154.9 104.5C154.2 108.0 153.1 111.5 151.7 114.8C150.3 118.2 148.5 121.4 146.5 124.5C144.5 127.6 142.2 130.6 139.6 133.2C137.1 135.8 134.1 138.0 131.1 140.0C128.0 142.0 124.6 143.8 121.3 145.2C117.9 146.6 114.5 147.7 110.9 148.4C107.4 149.2 103.6 149.6 100.0 149.6C96.4 149.6 92.6 149.2 89.1 148.4C85.5 147.7 82.1 146.6 78.7 145.2C75.4 143.8 72.0 142.0 68.9 140.0C65.9 138.0 62.9 135.8 60.4 133.2C57.8 130.6 55.5 127.6 53.5 124.5C51.5 121.4 49.7 118.2 48.3 114.8C46.9 111.5 45.8 108.0 45.1 104.5C44.4 100.9 44.2 95.4 44.0 93.6M100.0 149.6L100.0 50.4"
          stroke-width="5"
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
    background: radial-gradient(120% 60% at 50% 18%, var(--bg-glow) 0%, transparent 70%);
  }
  .hearth {
    width: min(58vw, 230px);
    margin: 8px auto 0;
    filter: drop-shadow(0 0 28px var(--glow));
  }
  .hearth .halo {
    fill: var(--glow);
    opacity: 0.35;
  }
  .hearth .ring {
    stroke: var(--ring);
  }
  .hearth .glyph {
    stroke: var(--accent);
  }
  .hearth svg {
    display: block;
    width: 100%;
    height: auto;
    animation: breathe 6s ease-in-out infinite;
  }
  @keyframes breathe {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.9;
      transform: scale(0.99);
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
    color: var(--accent);
    font: 600 14px var(--sans);
  }
  h1 {
    margin: 2px 0 6px;
    font: 600 44px/1.05 var(--serif);
    color: var(--text);
    text-shadow: 0 2px 18px rgba(240, 131, 42, 0.25);
  }
  .lede {
    margin: 10px auto 0;
    max-width: 30ch;
    color: var(--muted);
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
    border: 1px solid var(--line);
    background: linear-gradient(180deg, var(--surface), var(--bg));
    color: var(--text);
    font: inherit;
  }
  button:disabled {
    opacity: 0.78;
  }
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .label {
    font: 600 19px/1.2 var(--serif);
  }
  .note {
    color: var(--muted);
    font-size: 15px;
  }
  .soon {
    color: var(--accent);
    font-size: 13px;
  }
  footer {
    margin-top: auto;
    text-align: center;
    color: var(--muted);
    font-size: 13px;
  }
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--good);
    margin-right: 6px;
  }
  .dot.off {
    background: var(--accent-deep);
  }
</style>
