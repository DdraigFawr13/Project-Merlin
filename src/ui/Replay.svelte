<script lang="ts">
  // Replay (P1.S4): the ideal rune behind the player's own trace, the faulty stroke marked in
  // ember, and the trace redrawn at the speed it was drawn. Shows results only (GAME-02).
  // P2.S5: the ideal first draws itself stroke by stroke, as in the rune guide, then the trace plays.
  // P3.S1 (D-020): once it has played, the strokes that lost points are lit on the player's own ink
  // with their cost; the named one pulses, and a tap on a badge shows Maren's line for it.
  import { buildGuide, drawnUpTo, pathData, smoothPath } from '../mentor/index.ts';
  import { untrack } from 'svelte';
  import RingMarks from './RingMarks.svelte';
  import type { Replay } from '../mentor/index.ts';

  let { replay }: { replay: Replay } = $props();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ms = $state(0);
  let playing = $state(false);
  let frame = 0;
  /** Bumped on each play so the ideal draws itself again. */
  let run = $state(0);
  /** Seconds each ideal stroke takes to draw, and the pause before the next. */
  const STROKE_S = 0.5;
  const STEP_S = 0.6;
  const idealMs = $derived(replay.ideal.length * STEP_S * 1000);

  /** The mark whose lines are shown, by index into replay.marks. */
  let picked: number | null = $state(null);

  function play() {
    cancelAnimationFrame(frame);
    picked = null;
    if (reduced) {
      ms = replay.durationMs;
      return;
    }
    run++;
    ms = 0;
    // The trace starts once the ideal has drawn itself.
    const start = performance.now() + idealMs;
    playing = true;
    const tick = (now: number) => {
      ms = Math.max(0, now - start);
      if (ms < replay.durationMs) frame = requestAnimationFrame(tick);
      else {
        ms = replay.durationMs;
        playing = false;
      }
    };
    frame = requestAnimationFrame(tick);
  }

  $effect(() => {
    void replay;
    untrack(play); // play() reads and bumps `run`; only a new replay restarts it here
    return () => cancelAnimationFrame(frame);
  });

  const shown = $derived(drawnUpTo(replay, ms));
  const done = $derived(ms >= replay.durationMs && !playing);
  const lost = $derived(new Set(replay.marks.map((m) => m.drawn)));
  const pts = (n: number) => `${n} point${n === 1 ? '' : 's'}`;
  const unit = $derived(Math.max(replay.box[2], replay.box[3]) / 100);
  // Stroke numbers and direction arrows on the ideal, as in the rune guide (P2.S1).
  const guide = $derived(
    buildGuide(
      replay.ideal.map((s) => s.points),
      replay.ring.r * 1.6,
    ),
  );
</script>

<figure>
  <svg viewBox={replay.box.join(' ')} role="img" aria-label="Your trace over the ideal rune">
    <RingMarks
      transform="translate({replay.ring.cx - replay.ring.r} {replay.ring.cy - replay.ring.r}) scale({replay
        .ring.r / 50})"
    />
    {#key run}
      {#each replay.ideal as s, j (j)}
        <g style="--delay: {j * STEP_S}s; --dur: {STROKE_S}s">
          <path
            d={smoothPath(s.points)}
            pathLength="1"
            class="ideal"
            class:marked={s.marked}
            stroke-width={unit * (s.marked ? 3.2 : 2.2)}
          />
          <circle
            cx={s.points[0].x}
            cy={s.points[0].y}
            r={unit * (s.marked ? 2.6 : 1.8)}
            class="start"
            class:marked={s.marked}
          />
        </g>
      {/each}
      {#each guide as g, j (j)}
        <g class="marks" style="--delay: {j * STEP_S}s">
          {#each [...g.arrows, g.end] as a, k (k)}
            <path
              class="arrow"
              class:marked={replay.ideal[j].marked}
              d="M-4 -4.5 L5 0 L-4 4.5 Z"
              transform="translate({a.x} {a.y}) rotate({a.angle}) scale({unit * 0.55})"
            />
          {/each}
          <text x={g.badge.x} y={g.badge.y} font-size={unit * 6} class:marked={replay.ideal[j].marked}>
            {j + 1}
          </text>
        </g>
      {/each}
    {/key}
    {#each shown as s, i (i)}
      <path d={pathData(s)} class="drawn" class:lost={done && lost.has(i)} stroke-width={unit * 1.6} />
    {/each}
    {#if done}
      {#each replay.marks as m, k (k)}
        <g
          class="mark"
          class:named={m.named}
          class:on={picked === k}
          role="button"
          tabindex="0"
          aria-label="Lost {pts(m.cost)}{m.drawn === null ? ' on the whole rune' : ''}. Show Maren's line"
          transform="translate({m.x + unit * 4} {m.y - unit * 4})"
          onclick={() => (picked = picked === k ? null : k)}
          onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (picked = picked === k ? null : k)}
        >
          <circle r={unit * 6} />
          <text font-size={unit * 5}>−{m.cost}</text>
        </g>
      {/each}
    {/if}
  </svg>
  <figcaption>
    <span><i class="key ideal-key"></i>Ideal</span>
    <span><i class="key drawn-key"></i>Yours</span>
    {#if replay.ideal.some((s) => s.marked)}<span><i class="key marked-key"></i>The stroke to fix</span>{/if}
    {#if done && replay.marks.length > 0}<span><i class="key lost-key"></i>Lost points</span>{/if}
    <button type="button" onclick={play} disabled={playing}>Replay</button>
    {#if done && replay.marks.length > 0}
      <p class="tap" aria-live="polite">
        {#if picked !== null && replay.marks[picked]}
          {#each replay.marks[picked].faults as f, i (i)}
            <span class="said">
              <span class="who">Maren:</span>
              {f.text} <span class="cost">−{f.cost}</span>
            </span>
          {/each}
        {:else}
          Tap a mark to hear what lost those points.
        {/if}
      </p>
    {/if}
  </figcaption>
</figure>

<style>
  figure {
    margin: 0;
  }
  svg {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
  }
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ideal {
    stroke: var(--muted);
    stroke-opacity: 0.45;
    stroke-dasharray: 1;
    animation: ink var(--dur) ease-in-out var(--delay) both;
  }
  .start,
  .marks {
    animation: show 0.2s linear var(--delay) both;
  }
  @keyframes ink {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes show {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ideal,
    .start,
    .marks {
      animation: none;
    }
  }
  .ideal.marked {
    stroke: var(--accent);
    stroke-opacity: 0.9;
    filter: drop-shadow(0 0 6px var(--glow));
  }
  .start {
    fill: var(--muted);
    fill-opacity: 0.6;
  }
  .start.marked {
    fill: var(--accent);
    fill-opacity: 1;
  }
  .arrow {
    fill: var(--muted);
    fill-opacity: 0.7;
    stroke: none;
  }
  .arrow.marked {
    fill: var(--accent);
    fill-opacity: 1;
  }
  text {
    fill: var(--text);
    stroke: var(--bg);
    stroke-width: 0.25em;
    paint-order: stroke;
    font-family: var(--sans);
    font-weight: 700;
    text-anchor: middle;
    dominant-baseline: central;
  }
  text.marked {
    fill: var(--accent);
  }
  .drawn {
    stroke: var(--text);
  }
  .drawn.lost {
    stroke: var(--warn);
  }
  .mark {
    cursor: pointer;
    outline: none;
  }
  .mark circle {
    fill: var(--bg);
    stroke: var(--warn);
    stroke-width: 0.35%;
  }
  .mark text {
    fill: var(--warn);
    stroke: none;
  }
  .mark.on circle,
  .mark:focus-visible circle {
    fill: var(--warn);
  }
  .mark.on text,
  .mark:focus-visible text {
    fill: var(--bg);
  }
  .mark.named circle {
    animation: pulse 1.4s ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      stroke-width: 1.2%;
      filter: drop-shadow(0 0 6px var(--warn));
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .mark.named circle {
      animation: none;
    }
  }
  .tap {
    flex-basis: 100%;
    margin: 0;
    color: var(--muted);
    font-size: 15px;
    display: grid;
    gap: 6px;
  }
  .said {
    color: var(--text);
    font: 17px/1.4 var(--serif);
  }
  .said .who {
    color: var(--accent);
  }
  .said .cost {
    color: var(--warn);
    font: 14px var(--sans);
    font-variant-numeric: tabular-nums;
  }
  .lost-key {
    background: var(--warn);
  }
  figcaption {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 14px;
    margin-top: 8px;
    color: var(--muted);
    font-size: 14px;
  }
  .key {
    display: inline-block;
    width: 16px;
    height: 4px;
    border-radius: 2px;
    margin-right: 6px;
    vertical-align: middle;
  }
  .ideal-key {
    background: var(--muted);
    opacity: 0.6;
  }
  .drawn-key {
    background: var(--text);
  }
  .marked-key {
    background: var(--accent);
  }
  button {
    margin-left: auto;
    min-height: 44px;
    padding: 0 16px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--text);
    font: inherit;
  }
  button:disabled {
    opacity: 0.6;
  }
</style>
