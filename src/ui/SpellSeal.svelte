<script lang="ts">
  // The spell as one circle after the cast (P2.S2, D-017): the first rune's glyph in the middle,
  // the others as small seals on the rim, clockwise from the top. The ring shows the band: lit for
  // Strong or Sound, dim for Weak, cracked for a fizzle. Decoration only: it shows a result.
  // P3.S2 (D-020): given the player's own ink, the circle is drawn from it instead: their vessel
  // as the ring's glyph, their heart inside, their marks in their notches.
  import type { Band } from '../engine/casting/index.ts';
  import { defaultRuneSet } from '../engine/runes/index.ts';
  import type { SpellInk } from '../game/prologue.ts';
  import { pathData, smoothPath } from '../mentor/index.ts';
  import RingMarks from './RingMarks.svelte';
  import type { RingState } from './RingMarks.svelte';

  let {
    words,
    band,
    label,
    ink = null,
  }: { words: readonly string[]; band: Band; label: string; ink?: readonly SpellInk[] | null } = $props();

  const state: RingState = $derived(
    band === 'strong' || band === 'sound' ? 'lit' : band === 'weak' ? 'dim' : 'cracked',
  );
  const glyphs = $derived(
    words
      .map((w) => defaultRuneSet.runes.find((r) => r.word === w))
      .filter((r) => r !== undefined)
      .map((r, i, all) => {
        if (i === 0) return { r, transform: 'translate(15 15) scale(0.7)', seal: null };
        // Rim seals spread over the top of the ring, centred on 12 o'clock.
        const n = all.length - 1;
        const deg = -90 + (i - 1 - (n - 1) / 2) * 50;
        const cx = 50 + 50 * Math.cos((deg * Math.PI) / 180);
        const cy = 50 + 50 * Math.sin((deg * Math.PI) / 180);
        const s = 0.26;
        return { r, transform: `translate(${cx - 50 * s} ${cy - 50 * s}) scale(${s})`, seal: { cx, cy } };
      }),
  );
</script>

<svg class="seal motion {state}" viewBox="-18 -18 136 136" role="img" aria-label={label}>
  <RingMarks {state} />
  {#if ink}
    {#each ink as part, i (i)}
      {#each part.strokes as s, k (k)}<path class="glyph ink {part.role}" d={pathData(s)} />{/each}
    {/each}
  {:else}
    {#each glyphs as g, i (i)}
      {#if g.seal}<circle class="seal-bg" cx={g.seal.cx} cy={g.seal.cy} r="14" />{/if}
      <g transform={g.transform}>
        {#if g.seal}<RingMarks {state} />{/if}
        {#each g.r.strokes as s, k (k)}<path class="glyph" class:small={!!g.seal} d={smoothPath(s)} />{/each}
      </g>
    {/each}
  {/if}
</svg>

<style>
  .seal {
    display: block;
    width: 112px;
    height: 112px;
    animation: rise 0.6s ease-out both;
  }
  /* P5.S3 cast moment (D-023): a lit circle blooms with light as it rises, then settles. */
  .seal.lit {
    animation:
      rise 0.6s ease-out both,
      bloom 1.4s ease-out both;
  }
  .glyph {
    fill: none;
    stroke: var(--text);
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .glyph.small {
    stroke-width: 9;
  }
  .glyph.ink {
    stroke-width: 3.5;
  }
  .glyph.ink.mark {
    stroke-width: 2.5;
  }
  .lit .glyph {
    stroke: var(--accent);
    filter: drop-shadow(0 0 4px var(--glow));
  }
  .dim .glyph {
    opacity: 0.5;
  }
  .cracked .glyph {
    stroke: var(--muted);
    opacity: 0.5;
  }
  .seal-bg {
    fill: var(--surface);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: scale(0.9);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  @keyframes bloom {
    0% {
      filter: drop-shadow(0 0 0 transparent);
    }
    35% {
      filter: drop-shadow(0 0 16px var(--accent));
    }
    100% {
      filter: drop-shadow(0 0 5px var(--glow));
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .seal,
    .seal.lit {
      animation: none;
    }
  }
</style>
