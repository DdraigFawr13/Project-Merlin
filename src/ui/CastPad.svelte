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

  // The runes the player knows, drawn small so the shapes are always at hand.
  const book = $derived(
    defaultRuneSet.runes
      .filter((r) => knows.known.includes(r.word) || knows.partlyKnown.includes(r.word))
      .map((r) => ({
        name: r.name,
        partly: knows.partlyKnown.includes(r.word),
        paths: r.strokes.map((s) => pathData(s)),
        starts: r.strokes.map((s) => s[0]),
      })),
  );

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
  <details class="book">
    <summary>Your runes</summary>
    <ul>
      {#each book as b (b.name)}
        <li>
          <svg viewBox="-8 -8 116 116" aria-hidden="true">
            {#each b.paths as d, i (i)}<path {d} /><circle
                cx={b.starts[i].x}
                cy={b.starts[i].y}
                r="7"
              />{/each}
          </svg>
          <span>
            {b.name}{#if b.partly}<em> half-learnt</em>{/if}
          </span>
        </li>
      {/each}
    </ul>
  </details>

  <p class="spell" aria-live="polite">
    {#if runes.length === 0}
      <span class="dim">No runes yet</span>
    {:else}
      {#each runes as r, i (i)}<span class="chip">{r.template.name}</span>{/each}
    {/if}
  </p>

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
    {#if strokes.length === 0}<text x="50%" y="50%">
        {runes.length === 0 ? 'Trace the first rune' : 'Trace the next rune'}
      </text>{/if}
  </svg>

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
  .book summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    color: var(--ember);
    cursor: pointer;
  }
  .book ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .book li {
    display: grid;
    justify-items: center;
    gap: 2px;
    font-size: 14px;
    text-align: center;
  }
  .book svg {
    width: 52px;
    height: 52px;
  }
  .book path {
    fill: none;
    stroke: var(--dim);
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .book circle {
    fill: var(--ember);
  }
  .book em {
    display: block;
    color: var(--dim);
    font-size: 12px;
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
    border: 1px solid var(--ember);
    color: var(--ember);
    font: 600 16px var(--serif);
  }
  .dim {
    color: var(--dim);
    font-size: 15px;
  }
  .pad {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    max-height: 52dvh;
    background: var(--soot);
    border: 1px solid var(--ash);
    border-radius: 12px;
    touch-action: none;
    user-select: none;
  }
  .pad path {
    fill: none;
    stroke: var(--parchment);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .pad text {
    fill: var(--dim);
    font: 16px var(--sans);
    text-anchor: middle;
    dominant-baseline: middle;
  }
  .notice {
    margin: 0;
    font: 17px/1.4 var(--serif);
  }
  .who {
    color: var(--ember);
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
    border: 1px solid var(--ash);
    background: var(--soot);
    color: var(--parchment);
    font: inherit;
  }
  button:focus-visible {
    outline: 2px solid var(--ember);
    outline-offset: 2px;
  }
  button:disabled {
    opacity: 0.5;
  }
  .primary {
    background: var(--ember-deep);
    border-color: var(--ember);
    font-weight: 600;
  }
</style>
