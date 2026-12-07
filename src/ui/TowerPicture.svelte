<script lang="ts">
  // The Ember Archive drawn in code (P6.S1, D-024): a night sky, the ruined tower and one window
  // per room, lit once the room is rebuilt. A placeholder until an art direction is chosen
  // (Morgan's note on round questions-tower-1). Decoration plus a tap target per window; the
  // room list under it carries the same choices for screen readers.
  import type { Room, Tower } from '../game/tower.ts';

  let {
    rooms,
    tower,
    picked = null,
    onpick,
  }: {
    rooms: readonly Room[];
    tower: Tower;
    picked?: string | null;
    onpick: (id: string) => void;
  } = $props();

  /** Where each room's window sits on the tower, top to bottom. */
  const spots: Record<string, { x: number; y: number; w: number; h: number }> = {
    observatory: { x: 154, y: 44, w: 12, h: 12 },
    library: { x: 153, y: 70, w: 14, h: 18 },
    alchemy: { x: 145, y: 102, w: 10, h: 14 },
    forge: { x: 166, y: 102, w: 10, h: 14 },
    'hearth-hall': { x: 151, y: 134, w: 18, h: 26 },
  };
  const stars = [
    [30, 22],
    [70, 40],
    [120, 18],
    [200, 34],
    [232, 14],
    [282, 52],
    [300, 24],
    [20, 74],
    [292, 90],
    [96, 66],
  ];
  const lit = (id: string) => tower.rooms.includes(id);
</script>

<svg
  class="tower motion"
  viewBox="0 0 320 190"
  role="img"
  aria-label="The Ember Archive: {tower.rooms.length} of {rooms.length} rooms rebuilt"
>
  <defs>
    <radialGradient id="tower-sky" cx=".5" cy=".15" r=".95">
      <stop offset="0" class="sky-top" />
      <stop offset="1" class="sky-bottom" />
    </radialGradient>
    <radialGradient id="tower-glow" r=".5">
      <stop offset="0" class="glow-in" />
      <stop offset="1" class="glow-out" />
    </radialGradient>
  </defs>
  <rect width="320" height="190" fill="url(#tower-sky)" />
  {#each stars as [x, y], i (i)}<circle class="star" cx={x} cy={y} r="1" />{/each}
  <circle class="moon" cx="262" cy="36" r="13" />
  <circle class="moon-cut" cx="268" cy="32" r="11" />
  <path class="hill" d="M0 168 Q60 148 120 158 T240 154 T320 162 V190 H0Z" />
  <path class="body" d="M132 168 L138 58 L130 50 L160 22 L190 50 L182 58 L188 168Z" />
  <path class="crack" d="M138 58 L148 50 L144 42" />
  {#each rooms as room (room.id)}
    {@const s = spots[room.id]}
    {#if s}
      {#if lit(room.id)}<circle
          cx={s.x + s.w / 2}
          cy={s.y + s.h / 2}
          r={s.w * 1.3}
          fill="url(#tower-glow)"
        />{/if}
      <rect
        class="window"
        class:lit={lit(room.id)}
        class:picked={picked === room.id}
        x={s.x}
        y={s.y}
        width={s.w}
        height={s.h}
        rx={s.w / 2}
        onclick={() => onpick(room.id)}
        role="presentation"
      />
    {/if}
  {/each}
</svg>

<style>
  .tower {
    display: block;
    width: 100%;
    border-radius: 12px;
    border: 1px solid var(--line);
    animation: screen-in 0.4s ease-out both;
  }
  .sky-top {
    stop-color: var(--bg-glow);
  }
  .sky-bottom {
    stop-color: var(--bg);
  }
  .glow-in {
    stop-color: var(--accent);
    stop-opacity: 0.8;
  }
  .glow-out {
    stop-color: var(--accent);
    stop-opacity: 0;
  }
  .star {
    fill: var(--muted);
    fill-opacity: 0.6;
  }
  .moon {
    fill: var(--text);
    fill-opacity: 0.85;
  }
  .moon-cut,
  .crack {
    fill: var(--bg-glow);
    stroke: var(--bg-glow);
    stroke-width: 3;
  }
  .moon-cut {
    stroke: none;
  }
  .crack {
    fill: none;
  }
  .hill {
    fill: var(--bg);
    filter: brightness(0.6);
  }
  .body {
    fill: var(--bg);
    stroke: var(--ring);
    stroke-opacity: 0.55;
  }
  .window {
    fill: var(--line);
    cursor: pointer;
  }
  .window.lit {
    fill: var(--accent);
  }
  .window.picked {
    stroke: var(--text);
    stroke-width: 1.5;
  }
</style>
