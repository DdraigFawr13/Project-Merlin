<script lang="ts">
  // The title screen as a hub (P5.S2, D-023): Continue the Prologue, the Training yard, the mage
  // sheet and settings. Screens load on first tap so the title screen stays inside the first-load
  // budget (WEB-06); it reads only the scene ids and the save's finished quests to label Continue.
  import type { Component } from 'svelte';
  import { SAVE_KEY } from './game/save-key.ts';
  import { resumePoint } from './game/resume.ts';
  import { settings } from './ui/settings.svelte.ts';

  type Props = { onback: () => void; start?: number; ondone?: () => void };
  type Loader = () => Promise<{ default: Component<Props> }>;

  /** The Prologue's scenes, loaded just after the title shows (its text is not first-load weight). */
  let scenes: { id: string; title: string }[] = $state.raw([]);
  import('./data/prologue.json').then((m) => {
    scenes = m.default.scenes.map((s) => ({ id: s.id, title: s.title }));
  });
  /** The save's finished quests, read straight from the phone; anything unreadable counts as none. */
  function finishedQuests(): string[] {
    try {
      const quests = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')?.progress?.quests;
      return Array.isArray(quests) ? quests.filter((q) => typeof q === 'string') : [];
    } catch {
      return [];
    }
  }

  let Screen: Component<Props> | null = $state(null);
  let start = $state(0);
  /** Bumped on return to the title, so Continue reads the save again. */
  let visits = $state(0);
  const resume = $derived.by(() => {
    void visits;
    return resumePoint(
      scenes.map((s) => s.id),
      finishedQuests(),
    );
  });
  const resumeLabel = $derived(
    scenes.length === 0
      ? { label: 'The Prologue', note: 'Three scenes and the Ash Wraith' }
      : resume.kind === 'begin'
        ? { label: 'Begin the Prologue', note: 'Three scenes and the Ash Wraith' }
        : resume.kind === 'continue'
          ? {
              label: 'Continue the Prologue',
              note: `Scene ${resume.index + 1} of ${scenes.length}: ${scenes[resume.index].title}`,
            }
          : { label: 'Play the Prologue again', note: 'From the cold hearth to the Ash Wraith' },
  );

  const entries: { id: string; label: string; note: string; open: Loader }[] = [
    {
      id: 'tower',
      label: 'The tower',
      note: 'Rebuild the Archive; the spell book is in the Library',
      open: () => import('./ui/Tower.svelte'),
    },
    {
      id: 'yard',
      label: 'Training yard',
      note: 'Runes, voice and wand; Maren names one fault',
      open: () => import('./ui/TrainingYard.svelte'),
    },
    {
      id: 'sheet',
      label: 'Mage sheet',
      note: 'Precision, XP, mastery and Lux at dusk',
      open: () => import('./ui/MageSheet.svelte'),
    },
  ];

  async function go(open: Loader, from = 0) {
    start = from;
    Screen = (await open()).default;
  }
  const prologue: Loader = () => import('./ui/Prologue.svelte');
  /** The Prologue, after Maren's welcome the first time (P5.S3b). */
  function openPrologue() {
    if (settings.data.welcomed) go(prologue, resume.index);
    else go(() => import('./ui/Welcome.svelte'));
  }
  function back() {
    Screen = null;
    visits += 1;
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
  <Screen onback={back} {start} ondone={() => go(prologue, resume.index)} />
{:else}
  <main class="title">
    <button
      type="button"
      class="gear"
      aria-label="Settings"
      onclick={() => go(() => import('./ui/Settings.svelte'))}
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3.2" />
        <path
          d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"
        />
      </svg>
    </button>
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
      <button type="button" class="main-entry" onclick={openPrologue}>
        <span class="label">{resumeLabel.label}</span>
        <span class="note">{resumeLabel.note}</span>
      </button>
      {#each entries as e (e.id)}
        <button type="button" onclick={() => go(e.open)}>
          <span class="label">{e.label}</span>
          <span class="note">{e.note}</span>
        </button>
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
    position: relative;
    animation: screen-in 0.22s ease-out both;
  }
  .gear {
    position: absolute;
    top: max(12px, env(safe-area-inset-top));
    right: max(12px, env(safe-area-inset-right));
    display: grid;
    place-items: center;
    width: 44px;
    min-height: 44px;
    padding: 0;
    border-color: transparent;
    background: none;
    color: var(--muted);
  }
  .main-entry {
    border-color: var(--accent);
    background: linear-gradient(180deg, var(--accent-deep), var(--surface));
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
