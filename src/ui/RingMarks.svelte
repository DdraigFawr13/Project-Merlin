<svelte:options namespace="svg" />

<script module lang="ts">
  export type RingState = 'idle' | 'lit' | 'dim' | 'cracked';
</script>

<script lang="ts">
  // The rune ring (P2.S2, D-017): drawn by the game around a 0-100 glyph box, centre (50, 50),
  // never traced. Its state shows how the cast went: lit (Strong or Sound), dim (Weak) or
  // cracked (fizzle). Pure decoration; it grades nothing.
  let { state = 'idle', transform }: { state?: RingState; transform?: string } = $props();

  const ticks = Array.from({ length: 8 }, (_, k) => {
    const a = ((k * 45 - 90) * Math.PI) / 180;
    return {
      x1: 50 + 44 * Math.cos(a),
      y1: 50 + 44 * Math.sin(a),
      x2: 50 + 50 * Math.cos(a),
      y2: 50 + 50 * Math.sin(a),
    };
  });
</script>

<g class="ring {state}" {transform} aria-hidden="true">
  <circle class="outer" cx="50" cy="50" r="50" />
  <circle class="inner" cx="50" cy="50" r="44" />
  {#each ticks as t, k (k)}<line x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />{/each}
</g>

<style>
  .ring {
    fill: none;
    stroke: var(--ring);
    stroke-linecap: round;
    transition:
      stroke 0.4s,
      opacity 0.4s;
  }
  .outer {
    stroke-width: 1.6;
    stroke-opacity: 0.7;
  }
  .inner {
    stroke-width: 0.7;
    stroke-opacity: 0.4;
  }
  line {
    stroke-width: 1;
    stroke-opacity: 0.6;
  }
  .lit {
    stroke: var(--accent);
    filter: drop-shadow(0 0 3px var(--glow));
  }
  .lit .outer {
    stroke-opacity: 1;
    stroke-width: 2.2;
  }
  .dim {
    opacity: 0.45;
  }
  .cracked {
    stroke: var(--warn);
    opacity: 0.7;
  }
  .cracked .outer {
    stroke-dasharray: 38 6 22 9 54 5 30 12;
  }
  .cracked .inner {
    stroke-dasharray: 20 10 30 14;
  }
</style>
