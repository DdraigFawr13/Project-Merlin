<script lang="ts">
  // A wand motion on screen (P4.S2): the gesture's ideal path, drawn tip first so it can play as
  // a guide, and the player's own trail over it. When the reader named a phase of the motion, that
  // third of the ideal turns the warning colour with its cost. Shows results only (GAME-02).
  import { resample } from '../engine/wand/index.ts';
  import type { Gesture } from '../engine/wand/index.ts';
  import { smoothPath } from '../mentor/index.ts';

  type XY = { x: number; y: number };
  let {
    gesture = null,
    trail = null,
    play = 0,
    phase = null,
    cost = 0,
    live = false,
    label,
  }: {
    gesture?: Gesture | null;
    /** The player's path, x right and y up, in the 0-100 box. */
    trail?: readonly XY[] | null;
    /** Change it to draw the ideal again. */
    play?: number;
    /** Phase of the motion that lost points: 0 opening, 1 middle, 2 close. */
    phase?: number | null;
    cost?: number;
    /** The trail is still being swung: no ideal, no end arrow. */
    live?: boolean;
    label: string;
  } = $props();

  /** Fit points the way the reader does: centred, the larger side 100. y flipped for the screen. */
  function fitted(pts: readonly XY[]): XY[] {
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const s = Math.max(x1 - x0, y1 - y0) || 1;
    return pts.map((p) => ({
      x: 50 + ((p.x - (x0 + x1) / 2) / s) * 100,
      y: 50 - ((p.y - (y0 + y1) / 2) / s) * 100,
    }));
  }
  const flip = (pts: readonly XY[]) => pts.map((p) => ({ x: p.x, y: 100 - p.y }));
  const arrow = (pts: readonly XY[]) => {
    const n = pts.length;
    if (n < 2) return null;
    const a = pts[Math.max(0, n - 4)];
    const b = pts[n - 1];
    return { x: b.x, y: b.y, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  };

  const ideal = $derived(
    gesture
      ? fitted(
          resample(
            gesture.points.map(([x, y]) => ({ x, y })),
            60,
          ),
        )
      : null,
  );
  const third = $derived(ideal && phase !== null ? ideal.slice(phase * 20, phase * 20 + 21) : null);
  const mine = $derived(trail && trail.length > 1 ? (live ? fitted(trail) : flip(trail)) : null);
</script>

<svg class="trail" viewBox="-12 -12 124 124" role="img" aria-label={label}>
  {#if ideal}
    {#key gesture}
      {#key play}
        {#if !mine}<path class="track" d={smoothPath(ideal)} />{/if}
        <path class="ideal" class:under={mine} d={smoothPath(ideal)} pathLength="1" />
        <circle class="start" class:under={mine} cx={ideal[0].x} cy={ideal[0].y} r="4" />
        {#if !mine}
          {@const a = arrow(ideal)}
          {#if a}<path
              class="head"
              d="M-5 -5.5 L6 0 L-5 5.5 Z"
              transform="translate({a.x} {a.y}) rotate({a.angle})"
            />{/if}
        {/if}
      {/key}
    {/key}
  {/if}
  {#if third}
    <path class="lost" d={smoothPath(third)} />
    <text x={third[10].x} y={third[10].y - 9}>−{cost}</text>
  {/if}
  {#if mine}
    <path class="mine" d={smoothPath(mine)} />
    {#if !live}
      {@const a = arrow(mine)}
      <circle class="mine-start" cx={mine[0].x} cy={mine[0].y} r="3" />
      {#if a}<path
          class="mine-head"
          d="M-4 -4.5 L5 0 L-4 4.5 Z"
          transform="translate({a.x} {a.y}) rotate({a.angle})"
        />{/if}
    {/if}
  {/if}
</svg>

<style>
  .trail {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .track {
    stroke: var(--accent);
    stroke-opacity: 0.14;
    stroke-width: 4;
  }
  .ideal {
    stroke: var(--accent);
    stroke-width: 4;
    stroke-dasharray: 1;
    animation: ink 1.4s ease-in-out both;
  }
  .ideal.under {
    stroke-opacity: 0.6;
    stroke-width: 3;
    stroke-dasharray: 0.015 0.012;
    animation: none;
  }
  .start {
    fill: var(--accent);
  }
  .start.under {
    fill-opacity: 0.4;
  }
  .head {
    fill: var(--accent);
    animation: show 0.2s linear 1.3s both;
  }
  .lost {
    stroke: var(--warn);
    stroke-width: 7;
    stroke-opacity: 0.55;
    stroke-dasharray: 3 4;
  }
  text {
    fill: var(--warn);
    font: 700 10px var(--sans);
    text-anchor: middle;
  }
  .mine {
    stroke: var(--text);
    stroke-width: 2.6;
  }
  .mine-start,
  .mine-head {
    fill: var(--text);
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
    .head {
      animation: none;
    }
  }
</style>
