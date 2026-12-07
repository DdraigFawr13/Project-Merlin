<script lang="ts">
  // Settings (P5.S2, D-023): sound, vibration, reduced motion, and a fresh save. Settings live
  // apart from the save (settings.svelte.ts); a fresh save sets the old one aside, never deletes it.
  import ScreenHeader from './ScreenHeader.svelte';
  import { settings } from './settings.svelte.ts';
  import { sheet } from './sheet.svelte.ts';

  let { onback }: { onback: () => void } = $props();

  let confirming = $state(false);
  let freshDone = $state(false);
  function fresh() {
    sheet.startFresh();
    confirming = false;
    freshDone = true;
  }
</script>

<main class="screen">
  <ScreenHeader {onback} title="Settings" />

  <section class="card" aria-label="Sound and feel">
    <label class="switch">
      <input
        type="checkbox"
        role="switch"
        checked={settings.data.sound}
        onchange={(e) => settings.set('sound', e.currentTarget.checked)}
      />
      <span>Sound</span>
    </label>
    <p class="small">Soft tones made on the phone when a spell is cast. No sound files.</p>
    <label class="switch">
      <input
        type="checkbox"
        role="switch"
        checked={settings.data.vibrate}
        onchange={(e) => settings.set('vibrate', e.currentTarget.checked)}
      />
      <span>Vibration</span>
    </label>
    <p class="small">A short buzz on each cast, where the phone's browser allows it.</p>
    <label class="switch">
      <input
        type="checkbox"
        role="switch"
        checked={settings.data.reduceMotion}
        onchange={(e) => settings.set('reduceMotion', e.currentTarget.checked)}
      />
      <span>Reduce motion</span>
    </label>
    <p class="small">Screens and spells appear without moving. Also on when your phone asks for it.</p>
  </section>

  <section class="card" aria-label="Your save">
    <h2>Your save</h2>
    <p class="small">
      A fresh save starts the mage sheet and the Prologue over. Your current save is set aside on this phone,
      not deleted. Taught voice words are kept; forget them in the Training yard.
    </p>
    {#if freshDone}
      <p role="status">Fresh save started.</p>
    {:else if confirming}
      <p>Start over from level 1?</p>
      <div class="row">
        <button type="button" onclick={() => (confirming = false)}>Keep my save</button>
        <button type="button" class="warn" onclick={fresh}>Yes, start fresh</button>
      </div>
    {:else}
      <button type="button" class="wide" onclick={() => (confirming = true)}>Start a fresh save</button>
    {/if}
  </section>
</main>

<style>
  .card {
    display: grid;
    gap: 6px;
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface);
  }
  h2 {
    margin: 0;
    font: 600 20px var(--serif);
    color: var(--accent);
  }
  p {
    margin: 0;
  }
  .small {
    color: var(--muted);
    font-size: 14px;
    margin-bottom: 6px;
  }
  .switch {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    cursor: pointer;
  }
  .switch input {
    appearance: none;
    margin: 0;
    width: 44px;
    height: 26px;
    border-radius: 13px;
    background: var(--line);
    position: relative;
    transition: background 0.15s;
  }
  .switch input::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--text);
    transition: transform 0.15s;
  }
  .switch input:checked {
    background: var(--accent-deep);
  }
  .switch input:checked::after {
    transform: translateX(18px);
  }
  .switch input:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .row button {
    flex: 1;
  }
  button {
    min-height: 48px;
    padding: 0 16px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
    font: inherit;
  }
  .wide {
    width: 100%;
  }
  .warn {
    border-color: var(--warn-line);
    color: var(--warn);
  }
</style>
