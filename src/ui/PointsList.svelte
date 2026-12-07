<script lang="ts">
  // The points list (P3.S1, D-020): every rune of the cast with its grade and each fault with the
  // points it cost, one tap away under the marks on the ink. Shows results only (GAME-02).
  import type { Snippet } from 'svelte';
  import type { Fault } from '../engine/casting/index.ts';
  import { defaultMentor, faultName } from '../mentor/index.ts';

  let {
    runes,
    faults,
    children,
  }: {
    /** Each rune in cast order with its own tracing grade. */
    runes: readonly { name: string; grade: number }[];
    faults: readonly Fault[];
    /** Extra lines inside the list, such as mana and potency. */
    children?: Snippet;
  } = $props();

  const lost = $derived(faults.reduce((s, f) => s + f.cost, 0));
</script>

<details class="points">
  <summary>Points lost ({lost})</summary>
  {#each runes as r, i (i)}
    <div class="rune">
      <p class="head"><span>{r.name}</span><span class="num">{r.grade}</span></p>
      <ul>
        {#each faults.filter((f) => f.wordIndex === i) as f, k (k)}
          <li>
            {faultName(f.code, defaultMentor)}{#if f.segment !== undefined}, stroke {f.segment + 1}{/if}
            <span class="cost">−{f.cost}</span>
          </li>
        {:else}
          <li class="clean">Nothing lost</li>
        {/each}
      </ul>
    </div>
  {/each}
  {#if runes.length > 1}
    <p class="small">
      A spell's grade is half the average of its runes and half its weakest rune. Strong needs every rune at
      90 or more.
    </p>
  {/if}
  {@render children?.()}
</details>

<style>
  .points {
    color: var(--muted);
    font-size: 15px;
  }
  summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
  }
  .rune {
    margin: 4px 0 10px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    margin: 0 0 2px;
    color: var(--text);
    font: 600 16px var(--serif);
  }
  .num {
    font: 600 15px var(--sans);
    font-variant-numeric: tabular-nums;
  }
  ul {
    margin: 0;
    padding-left: 18px;
  }
  .cost {
    float: right;
    color: var(--warn);
    font-variant-numeric: tabular-nums;
  }
  .clean {
    list-style: none;
    margin-left: -18px;
  }
  .small {
    margin: 4px 0;
    font-size: 14px;
  }
</style>
