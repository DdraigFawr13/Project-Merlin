<script lang="ts">
  // How to draw a rune (P2.S1): each stroke in its own colour with its number at its start,
  // arrowheads in the drawing direction, and the strokes drawn one after another in order.
  // `play` restarts the drawing; `faint` is the see-through version laid under the trace pad.
  import type { Point } from '../engine/runes/index.ts';
  import { buildGuide, pathData } from '../mentor/index.ts';
  import RingMarks from './RingMarks.svelte';

  let {
    strokes,
    play = 0,
    faint = false,
    ring = true,
    label = 'How to draw the rune',
  }: {
    strokes: readonly (readonly Point[])[];
    /** Change it to draw the strokes again in order. */
    play?: number;
    faint?: boolean;
    /** Draw the rune ring the glyph sits in (D-017). */
    ring?: boolean;
    label?: string;
  } = $props();

  const guide = $derived(buildGuide(strokes));
  /** Seconds each stroke takes to draw, and the pause before the next. */
  const STROKE_S = 0.8;
  const STEP_S = 1.0;
</script>

<svg class="guide" class:faint viewBox="-14 -14 128 128" role="img" aria-label={label}>
  {#if ring}<RingMarks />{/if}
  {#key play}
    {#each guide as g, i (i)}
      <g class="stroke s{(i % 3) + 1}" style="--delay: {i * STEP_S}s; --dur: {STROKE_S}s">
        <path class="track" d={pathData(g.points)} />
        <path class="ink" d={pathData(g.points)} pathLength="1" />
        {#each [...g.arrows, g.end] as a, k (k)}
          <path
            class="arrow"
            d="M-6 -6.5 L7 0 L-6 6.5 Z"
            transform="translate({a.x} {a.y}) rotate({a.angle})"
          />
        {/each}
      </g>
    {/each}
    <!-- Numbers last, so a later stroke never covers an earlier stroke's number. -->
    {#each guide as g, i (i)}
      <g class="s{(i % 3) + 1}" style="--delay: {i * STEP_S}s">
        <circle class="badge" cx={g.badge.x} cy={g.badge.y} r="9" />
        <text x={g.badge.x} y={g.badge.y}>{i + 1}</text>
      </g>
    {/each}
  {/key}
</svg>

<style>
  .guide {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .s1 {
    --c: var(--stroke-1);
  }
  .s2 {
    --c: var(--stroke-2);
  }
  .s3 {
    --c: var(--stroke-3);
  }
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .track {
    stroke: var(--c);
    stroke-opacity: 0.18;
    stroke-width: 6;
  }
  .ink {
    stroke: var(--c);
    stroke-width: 6;
    stroke-dasharray: 1;
    animation: ink var(--dur) ease-in-out var(--delay) both;
  }
  .arrow,
  .badge,
  text {
    animation: show 0.2s linear var(--delay) both;
  }
  .arrow {
    fill: var(--c);
    stroke: var(--night);
    stroke-width: 1.5;
  }
  .badge {
    fill: var(--c);
    stroke: var(--night);
    stroke-width: 2;
  }
  text {
    fill: var(--night);
    font: 700 13px var(--sans);
    text-anchor: middle;
    dominant-baseline: central;
  }
  .faint {
    opacity: 0.45;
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
    .ink,
    .arrow,
    .badge,
    text {
      animation: none;
    }
  }
</style>
