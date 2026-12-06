<script lang="ts">
  // Replay (P1.S4): the ideal rune behind the player's own trace, the faulty stroke marked in
  // ember, and the trace redrawn at the speed it was drawn. Shows results only (GAME-02).
  import { buildGuide, drawnUpTo, pathData, smoothPath } from '../mentor/index.ts';
  import RingMarks from './RingMarks.svelte';
  import type { Replay } from '../mentor/index.ts';

  let { replay }: { replay: Replay } = $props();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ms = $state(0);
  let playing = $state(false);
  let frame = 0;

  function play() {
    cancelAnimationFrame(frame);
    if (reduced) {
      ms = replay.durationMs;
      return;
    }
    const start = performance.now();
    playing = true;
    const tick = (now: number) => {
      ms = now - start;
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
    play();
    return () => cancelAnimationFrame(frame);
  });

  const shown = $derived(drawnUpTo(replay, ms));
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
    {#each replay.ideal as s, j (j)}
      <path
        d={smoothPath(s.points)}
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
    {/each}
    {#each guide as g, j (j)}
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
    {/each}
    {#each shown as s, i (i)}
      <path d={pathData(s)} class="drawn" stroke-width={unit * 1.6} />
    {/each}
  </svg>
  <figcaption>
    <span><i class="key ideal-key"></i>Ideal</span>
    <span><i class="key drawn-key"></i>Yours</span>
    {#if replay.ideal.some((s) => s.marked)}<span><i class="key marked-key"></i>The stroke to fix</span>{/if}
    <button type="button" onclick={play} disabled={playing}>Replay</button>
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
