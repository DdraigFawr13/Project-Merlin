<script lang="ts">
  // Cast a spell rune by rune (P1.S5): trace a rune, tap Next rune, trace the next, tap Cast.
  // Each rune is read when it is added, so an unreadable one is retraced at once. Rules run in
  // src/game/prologue.ts; this screen only captures touches and hands them over (GAME-02).
  import type { CastContext, Spell } from '../engine/casting/index.ts';
  import { defaultRuneSet } from '../engine/runes/index.ts';
  import type { TracePoint } from '../engine/runes/index.ts';
  import { castSpell, readRune } from '../game/prologue.ts';
  import type { SpellOutcome, Teaches, TracedRune } from '../game/prologue.ts';
  import { pathData } from '../mentor/index.ts';
  import { runeGuide } from './guide.svelte.ts';
  import RingMarks from './RingMarks.svelte';
  import RuneGuide from './RuneGuide.svelte';

  let {
    ctx,
    knows,
    oncast,
    bonusFor,
  }: {
    ctx: CastContext;
    knows: Teaches;
    oncast: (o: SpellOutcome) => void;
    /** The spell's mastery bonus (P1.S6). */
    bonusFor?: (spell: Spell) => number;
  } = $props();

  let runes: TracedRune[] = $state.raw([]);
  let strokes: TracePoint[][] = $state.raw([]);
  let live: TracePoint[] | null = null;
  let notice = $state('');
  let pad: SVGSVGElement | undefined = $state();

  // The runes the player knows. With "Show rune" on, the chosen one is laid under the pad to
  // trace over, numbered in stroke order with arrows for direction (P2.S1).
  const book = $derived(
    defaultRuneSet.runes.filter((r) => knows.known.includes(r.word) || knows.partlyKnown.includes(r.word)),
  );
  const shown = $derived(book.find((r) => r.word === runeGuide.word) ?? book[0]);
  let replayGuide = $state(0);
  function show(word: string) {
    runeGuide.word = word;
    replayGuide++;
  }

  function at(e: PointerEvent): TracePoint {
    const r = pad!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
  }
  function down(e: PointerEvent) {
    if (!pad) return;
    pad.setPointerCapture(e.pointerId);
    notice = '';
    live = [at(e)];
    strokes = [...strokes, live];
  }
  function move(e: PointerEvent) {
    if (!live) return;
    live = [...live, at(e)];
    strokes = [...strokes.slice(0, -1), live];
  }
  function up() {
    live = null;
  }
  /** Read the rune on the pad and keep it. False when it was unreadable. */
  function addRune(): boolean {
    if (strokes.length === 0) return true;
    const r = readRune({ strokes });
    strokes = [];
    if (!r.rune) {
      notice = r.line.text;
      return false;
    }
    runes = [...runes, r.rune];
    return true;
  }
  function cast() {
    if (!addRune() || runes.length === 0) return;
    const outcome = castSpell(runes, ctx, bonusFor);
    runes = [];
    oncast(outcome);
  }
  function clear() {
    strokes = [];
    runes = [];
    notice = '';
  }
</script>

<div class="castpad">
  <div class="guide-bar">
    <label class="switch">
      <input type="checkbox" role="switch" bind:checked={runeGuide.on} />
      <span>Show rune</span>
    </label>
    {#if runeGuide.on}
      <div class="book" role="radiogroup" aria-label="Rune to show">
        {#each book as r (r.word)}
          <button
            type="button"
            role="radio"
            aria-checked={shown?.word === r.word}
            class:on={shown?.word === r.word}
            onclick={() => show(r.word)}
          >
            {r.name}{#if knows.partlyKnown.includes(r.word)}<em> half-learnt</em>{/if}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <p class="spell" aria-live="polite">
    {#if runes.length === 0}
      <span class="dim">No runes yet</span>
    {:else}
      {#each runes as r, i (i)}<span class="chip">{r.template.name}</span>{/each}
    {/if}
  </p>

  <div class="pad-wrap">
    <!-- The ring is drawn for the player; only the glyph inside is traced (D-017). -->
    <div class="under">
      <svg viewBox="-14 -14 128 128" aria-hidden="true"><RingMarks /></svg>
      {#if runeGuide.on && shown}
        <RuneGuide
          strokes={shown.strokes}
          play={replayGuide}
          faint
          ring={false}
          label="{shown.name} to trace over"
        />
      {/if}
    </div>
    <svg
      class="pad"
      bind:this={pad}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      role="img"
      aria-label="Trace a rune here"
    >
      {#each strokes as s, i (i)}
        <path d={pathData(s)} />
      {/each}
      {#if strokes.length === 0 && !runeGuide.on}<text x="50%" y="50%">
          {runes.length === 0 ? 'Trace the first rune' : 'Trace the next rune'}
        </text>{/if}
    </svg>
  </div>

  {#if notice}<p class="notice"><span class="who">Maren:</span> {notice}</p>{/if}

  <div class="actions">
    <button type="button" onclick={clear} disabled={strokes.length === 0 && runes.length === 0}>Clear</button>
    <button type="button" onclick={addRune} disabled={strokes.length === 0}>Next rune</button>
    <button
      type="button"
      class="primary"
      onclick={cast}
      disabled={strokes.length === 0 && runes.length === 0}
    >
      Cast
    </button>
  </div>
</div>

<style>
  .castpad {
    display: grid;
    gap: 10px;
  }
  .guide-bar {
    display: grid;
    gap: 8px;
  }
  .switch {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    color: var(--accent);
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
  .switch input:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .book {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .book button {
    flex: 0 1 auto;
    min-height: 44px;
    padding: 0 14px;
    font-size: 15px;
  }
  .book button.on {
    border-color: var(--accent);
    color: var(--accent);
  }
  .book em {
    color: var(--muted);
    font-size: 12px;
    font-style: normal;
  }
  .spell {
    margin: 0;
    min-height: 32px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .chip {
    padding: 2px 12px;
    border-radius: 999px;
    border: 1px solid var(--accent);
    color: var(--accent);
    font: 600 16px var(--serif);
  }
  .dim {
    color: var(--muted);
    font-size: 15px;
  }
  .pad-wrap {
    position: relative;
    width: 100%;
    max-width: 52dvh;
    aspect-ratio: 1;
    margin: 0 auto;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
  }
  .under {
    position: absolute;
    inset: 4%;
    pointer-events: none;
  }
  .under > :global(svg) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .pad {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
    user-select: none;
  }
  .pad path {
    fill: none;
    stroke: var(--text);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .pad text {
    fill: var(--muted);
    font: 16px var(--sans);
    text-anchor: middle;
    dominant-baseline: middle;
  }
  .notice {
    margin: 0;
    font: 17px/1.4 var(--serif);
  }
  .who {
    color: var(--accent);
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  button {
    flex: 1;
    min-height: 52px;
    padding: 0 10px;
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
  button:disabled {
    opacity: 0.5;
  }
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
</style>
