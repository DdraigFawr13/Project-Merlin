<script lang="ts">
  // Cast a spell part by part (P1.S5, staged in P3.S2 for heart and vessel, D-020): trace the
  // heart (an element) small in the middle, tap Next part, trace the vessel (a form) as the ring
  // around it, then any marks (Magna) big over the pad; each mark shrinks into its notch on the
  // vessel. Every part stays in place on the pad. Each part is read when it is added, so an
  // unreadable one is retraced at once. Rules run in src/game/prologue.ts; this screen only
  // captures touches and hands them over (GAME-02).
  import type { CastContext, Spell } from '../engine/casting/index.ts';
  import { defaultRuneSet, settleMark, vesselFrame } from '../engine/runes/index.ts';
  import type { TracePoint } from '../engine/runes/index.ts';
  import { castSpell, readRune, roleOf, slotOf } from '../game/prologue.ts';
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
  /** Marks that have finished shrinking into their notch, by index in `runes`. */
  let settled: number[] = $state.raw([]);

  const roles = $derived(runes.map((r) => roleOf(r.template.word)));
  /** What to trace next: the heart, then its vessel, then marks (D-020). */
  const stage = $derived(!roles.includes('heart') ? 'heart' : !roles.includes('vessel') ? 'vessel' : 'mark');
  const stageText = {
    heart: 'Trace the heart: an element, small in the middle',
    vessel: 'Trace the vessel: the form, as a ring around the heart',
    mark: 'Add a mark, traced big, or cast',
  } as const;
  const roleName = { heart: 'Heart', vessel: 'Vessel', mark: 'Mark' } as const;

  // The runes the player knows for this stage. With "Show rune" on, the chosen one is laid under
  // the pad to trace over, numbered in stroke order with arrows for direction (P2.S1); a heart's
  // guide is drawn small in the middle, where the heart goes.
  const book = $derived(
    defaultRuneSet.runes.filter(
      (r) => (knows.known.includes(r.word) || knows.partlyKnown.includes(r.word)) && roleOf(r.word) === stage,
    ),
  );
  const shown = $derived(book.find((r) => r.word === runeGuide.word) ?? book[0]);
  const HEART = 0.4;
  const guideStrokes = $derived(
    shown && stage === 'heart'
      ? shown.strokes.map((s) => s.map((p) => ({ x: 50 + (p.x - 50) * HEART, y: 50 + (p.y - 50) * HEART })))
      : shown?.strokes,
  );
  let replayGuide = $state(0);
  function show(word: string) {
    runeGuide.word = word;
    replayGuide++;
  }

  // Where each set mark sits: shrunk into its notch on the player's own vessel, once there is one.
  const frame = $derived.by(() => {
    const v = runes.find((r) => roleOf(r.template.word) === 'vessel');
    return v ? vesselFrame(v.trace.strokes, v.template) : null;
  });
  function markStyle(i: number): string {
    const r = runes[i];
    if (!frame || roles[i] !== 'mark') return '';
    const m = settleMark(r.trace.strokes, slotOf(r.template.word), frame);
    const [f, t, k] = [m.from, settled.includes(i) ? m.to : m.from, settled.includes(i) ? m.scale : 1];
    return `transform: translate(${t.x}px, ${t.y}px) scale(${k}) translate(${-f.x}px, ${-f.y}px)`;
  }
  $effect(() => {
    const waiting = frame ? roles.flatMap((r, i) => (r === 'mark' && !settled.includes(i) ? [i] : [])) : [];
    if (waiting.length === 0) return;
    const id = requestAnimationFrame(() => (settled = [...settled, ...waiting]));
    return () => cancelAnimationFrame(id);
  });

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
  /** Read the part on the pad and keep it. False when it was unreadable. */
  function addPart(): boolean {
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
    if (!addPart() || runes.length === 0) return;
    const outcome = castSpell(runes, ctx, bonusFor);
    runes = [];
    settled = [];
    oncast(outcome);
  }
  function clear() {
    strokes = [];
    runes = [];
    settled = [];
    notice = '';
  }
</script>

<div class="castpad">
  <div class="guide-bar">
    <label class="switch">
      <input type="checkbox" role="switch" bind:checked={runeGuide.on} />
      <span>Show rune</span>
    </label>
    {#if runeGuide.on && book.length > 0}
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
      <span class="dim">No parts yet</span>
    {:else}
      {#each runes as r, i (i)}<span class="chip">
          <em>{roleName[roles[i]]}</em>
          {r.template.name}
        </span>{/each}
    {/if}
  </p>

  <div class="pad-wrap">
    <!-- The ring is drawn for the player and fades once the vessel is the ring (D-017, D-020). -->
    <div class="under">
      <svg viewBox="-14 -14 128 128" aria-hidden="true">
        <RingMarks state={stage === 'heart' ? 'idle' : 'dim'} />
        {#if stage === 'heart'}<circle class="heart-zone" cx="50" cy="50" r={50 * HEART} />{/if}
      </svg>
      {#if runeGuide.on && shown && guideStrokes}
        <RuneGuide
          strokes={guideStrokes}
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
      {#each runes as r, i (i)}
        <g class="part {roles[i]}" style={markStyle(i)}>
          {#each r.trace.strokes as s, k (k)}<path d={pathData(s)} />{/each}
        </g>
      {/each}
      {#each strokes as s, i (i)}
        <path d={pathData(s)} />
      {/each}
      {#if strokes.length === 0 && runes.length === 0 && !runeGuide.on}<text x="50%" y="12%">
          Trace the heart in the middle
        </text>{/if}
    </svg>
  </div>
  <p class="stage">{stageText[stage]}</p>

  {#if notice}<p class="notice"><span class="who">Maren:</span> {notice}</p>{/if}

  <div class="actions">
    <button type="button" onclick={clear} disabled={strokes.length === 0 && runes.length === 0}>Clear</button>
    <button type="button" onclick={addPart} disabled={strokes.length === 0}>Next part</button>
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
  .chip em {
    color: var(--muted);
    font: 12px var(--sans);
    font-style: normal;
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
  .pad .part path {
    stroke: var(--accent);
    opacity: 0.85;
  }
  .pad .part.mark {
    transform-origin: 0 0;
    transition: transform 0.6s ease-in-out;
  }
  @media (prefers-reduced-motion: reduce) {
    .pad .part.mark {
      transition: none;
    }
  }
  .heart-zone {
    fill: none;
    stroke: var(--ring);
    stroke-width: 0.8;
    stroke-dasharray: 3 3;
    stroke-opacity: 0.7;
  }
  .stage {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
    text-align: center;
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
  .primary:disabled {
    /* A disabled primary button drops its gold edge so it no longer looks ready (P5.S1). */
    background: var(--surface);
    border-color: var(--line);
  }
</style>
