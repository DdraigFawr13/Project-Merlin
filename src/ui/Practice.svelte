<script lang="ts">
  // Practice runes (P1.S4): trace one rune, see its grade, Maren's one correction and the replay.
  // All rules run in practise(); this screen only captures touches and shows the result (GAME-02).
  import { defaultRuneSet } from '../engine/runes/index.ts';
  import GradeCount from './GradeCount.svelte';
  import type { RuneTemplate, TracePoint } from '../engine/runes/index.ts';
  import { practise } from '../game/practice.ts';
  import type { PracticeResult } from '../game/practice.ts';
  import { pathData } from '../mentor/index.ts';
  import ReplayView from './Replay.svelte';
  import RingMarks from './RingMarks.svelte';
  import RuneGuide from './RuneGuide.svelte';
  import PointsList from './PointsList.svelte';
  import SpellSeal from './SpellSeal.svelte';
  import { sheet } from './sheet.svelte.ts';
  import { isKnown } from '../game/tower.ts';
  import { untrack } from 'svelte';

  let {
    words = null,
    onresult,
  }: {
    /** Only these runes (a lesson); by default every rune the player knows (P6.S2). */
    words?: readonly string[] | null;
    /** Told about each graded trace, after the sheet records it. */
    onresult?: (r: PracticeResult) => void;
  } = $props();

  const runes = $derived(
    defaultRuneSet.runes.filter((r) => (words ? words.includes(r.word) : isKnown(sheet.tower, r.word))),
  );
  let chosen: RuneTemplate = $state.raw(untrack(() => runes[0]));
  let strokes: TracePoint[][] = $state.raw([]);
  let live: TracePoint[] | null = null;
  let result: PracticeResult | null = $state.raw(null);
  let pad: SVGSVGElement | undefined = $state();

  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;

  function at(e: PointerEvent): TracePoint {
    const r = pad!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
  }
  function down(e: PointerEvent) {
    if (result || !pad) return;
    pad.setPointerCapture(e.pointerId);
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
  function cast() {
    result = practise({ strokes }, chosen);
    if (result.grade !== null && result.band) sheet.practised(result.grade, result.band);
    onresult?.(result);
  }
  function clear() {
    strokes = [];
    result = null;
  }
  function pick(r: RuneTemplate) {
    chosen = r;
    clear();
  }

  /** Bumped to draw the guide again, stroke by stroke. */
  let replayGuide = $state(0);
</script>

<section class="practice" aria-label="Practice runes">
  {#if runes.length > 1}<div class="runes" role="radiogroup" aria-label="Rune to practise">
      {#each runes as r (r.word)}
        <button
          type="button"
          role="radio"
          aria-checked={chosen.word === r.word}
          class:on={chosen.word === r.word}
          onclick={() => pick(r)}
        >
          {r.name}
        </button>
      {/each}
    </div>{/if}

  <section class="brief">
    <button
      type="button"
      class="guide"
      onclick={() => replayGuide++}
      aria-label="Draw {chosen.name} again, stroke by stroke"
    >
      <RuneGuide strokes={chosen.strokes} play={replayGuide} label="How to draw {chosen.name}" />
    </button>
    <div>
      <p>{chosen.hint}</p>
      <p class="tip">Numbers show the order, arrows the direction. Tap the rune to watch it again.</p>
    </div>
  </section>

  {#if result?.replay}
    <ReplayView replay={result.replay} />
  {:else}
    <svg
      class="pad"
      bind:this={pad}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      role="img"
      aria-label="Trace the rune here"
    >
      <!-- The ring is drawn for the player; only the glyph inside is traced (D-017). -->
      <svg x="4%" y="4%" width="92%" height="92%" viewBox="-14 -14 128 128" aria-hidden="true">
        <RingMarks />
      </svg>
      {#each strokes as s, i (i)}
        <path d={pathData(s)} />
      {/each}
      {#if strokes.length === 0}<text x="50%" y="50%">Trace {chosen.name} here</text>{/if}
    </svg>
  {/if}

  {#if result}
    <section class="verdict" aria-live="polite">
      {#if result.template && result.grade !== null && result.band}
        <SpellSeal
          words={[result.template.word]}
          band={result.band}
          label="{result.template.name} in its ring, {bandLabel[result.band]}"
        />
        <p class="grade">
          <span class="name">{result.template.name}</span>
          <span class="num">
            {#key result}<GradeCount grade={result.grade} band={result.band} />{/key}
          </span>
          <span class="band {result.band}">{bandLabel[result.band]}</span>
        </p>
      {/if}
      <p class="line"><span class="who">Maren:</span> {result.line.text}</p>
      {#if result.template && result.grade !== null && result.faults.length > 0}
        <PointsList runes={[{ name: result.template.name, grade: result.grade }]} faults={result.faults} />
      {/if}
    </section>
  {/if}

  <div class="actions">
    {#if result}
      <button type="button" class="primary" onclick={clear}>Trace again</button>
    {:else}
      <button type="button" onclick={clear} disabled={strokes.length === 0}>Clear</button>
      <button type="button" class="primary" onclick={cast} disabled={strokes.length === 0}>Cast</button>
    {/if}
  </div>
</section>

<style>
  .practice {
    display: flex;
    flex-direction: column;
    gap: 14px;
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
  button:disabled {
    opacity: 0.5;
  }
  .runes {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .runes button {
    flex: 1 0 auto;
    padding: 0 12px;
  }
  .runes button.on {
    border-color: var(--accent);
    color: var(--accent);
  }
  .brief {
    display: grid;
    grid-template-columns: 132px 1fr;
    gap: 12px;
    align-items: center;
  }
  .brief .guide {
    width: 132px;
    height: 132px;
    padding: 6px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--surface);
  }
  .brief .guide:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .brief p {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  .brief .tip {
    margin-top: 6px;
    font-size: 14px;
  }
  .pad {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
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
  .verdict p {
    margin: 0 0 8px;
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
  .band.sound {
    color: var(--text);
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
  .actions {
    display: flex;
    gap: 10px;
    margin-top: auto;
  }
  .actions button {
    flex: 1;
    min-height: 52px;
  }
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
  .primary:disabled {
    /* A disabled primary button drops its gold edge so it no longer looks ready (P5.S1). */
    background: var(--surface);
    border-color: var(--line);
  }
</style>
