<script lang="ts">
  // The spell book in the Library (P6.S1, D-024): every word you can cast with its rune and what it
  // means, then every spell they make with its mastery rank. Ranks come from src/game/progress.ts;
  // this screen only shows them (GAME-02). Text is data in src/data/spellbook.json (GAME-04).
  import book from '../data/spellbook.json';
  import { defaultLexicon } from '../engine/casting/index.ts';
  import type { Slot } from '../engine/casting/index.ts';
  import { defaultRuneSet } from '../engine/runes/index.ts';
  import { masteryTable } from '../game/progress.ts';
  import { isKnown } from '../game/tower.ts';
  import RuneGuide from './RuneGuide.svelte';
  import { sheet } from './sheet.svelte.ts';

  const meaning = book.words as Record<string, string>;
  const groups = $derived(
    (['element', 'form', 'power'] as const satisfies readonly Slot[]).map((slot) => ({
      slot,
      title: book.slots[slot],
      words: [...defaultLexicon.words.values()]
        .filter((w) => w.slot === slot && isKnown(sheet.tower, w.id))
        .map((w) => ({ w, rune: defaultRuneSet.runes.find((r) => r.word === w.id) })),
    })),
  );
  const spells = $derived(
    masteryTable(sheet.progress, defaultLexicon).filter((s) => isKnown(sheet.tower, s.key.split('-')[0])),
  );
  /** Which rune to draw again, by word id, and a counter that restarts its drawing. */
  let replay: Record<string, number> = $state({});
</script>

<section class="book" aria-label="Spell book">
  <p class="intro">{book.intro}</p>
  {#each groups as g (g.slot)}
    <h2>{g.title}</h2>
    <ul class="words">
      {#each g.words as { w, rune } (w.id)}
        <li>
          {#if rune}
            <button
              type="button"
              class="rune"
              aria-label="Draw {w.name} again, stroke by stroke"
              onclick={() => (replay[w.id] = (replay[w.id] ?? 0) + 1)}
            >
              <RuneGuide strokes={rune.strokes} play={replay[w.id] ?? 0} label="How to draw {w.name}" />
            </button>
          {/if}
          <div>
            <p class="name">{w.name}</p>
            <p class="meaning">{meaning[w.id] ?? ''}</p>
            {#if w.slot !== 'power'}<p class="cost">{w.mana} mana</p>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {/each}

  <h2>Spells</h2>
  <p class="intro">A heart in a vessel. Strong casts raise a spell's rank.</p>
  <ul class="spells">
    {#each spells as s (s.key)}
      <li>
        <span class="name">{s.name}</span>
        <span class="rank" class:up={s.rank.count > 0}>{s.rank.name}</span>
        <span class="count">{s.rank.count} Strong</span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .book {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h2 {
    margin: 10px 0 0;
    font: 600 20px var(--serif);
    color: var(--accent);
  }
  p {
    margin: 0;
  }
  .intro {
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .words li {
    display: grid;
    grid-template-columns: 84px 1fr;
    gap: 12px;
    align-items: center;
    padding: 10px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface);
  }
  .rune {
    width: 84px;
    height: 84px;
    padding: 4px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--bg);
  }
  .rune:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .name {
    font: 600 18px var(--serif);
  }
  .meaning {
    font: 16px/1.4 var(--serif);
    color: var(--text);
  }
  .cost,
  .count {
    font-size: 14px;
    color: var(--muted);
  }
  .spells li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 10px;
    padding: 10px 0;
    border-top: 1px solid var(--line);
  }
  .rank {
    font-size: 14px;
    padding: 1px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
    justify-self: end;
  }
  .rank.up {
    color: var(--good);
    border-color: var(--good-line);
  }
</style>
