<script lang="ts">
  // One chore (P6.S3, D-024): what it asks for, the cast pad, and the verdict. Whether the cast
  // does the chore and what it pays is decided in src/game/chores.ts; the sheet records it.
  import { defaultLexicon } from '../engine/casting/index.ts';
  import type { Spell } from '../engine/casting/index.ts';
  import { askFor, choreRules, doneOn } from '../game/chores.ts';
  import type { Chore, ChoreVerdict } from '../game/chores.ts';
  import { castContext } from '../game/prologue.ts';
  import type { SpellOutcome } from '../game/prologue.ts';
  import { fill, masteryBonus } from '../game/progress.ts';
  import { isKnown } from '../game/tower.ts';
  import CastPad from './CastPad.svelte';
  import GradeCount from './GradeCount.svelte';
  import SpellSeal from './SpellSeal.svelte';
  import { sheet } from './sheet.svelte.ts';

  let { chore, ondone }: { chore: Chore; ondone: () => void } = $props();

  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;
  const knows = {
    known: [...defaultLexicon.words.keys()].filter((w) => isKnown(sheet.tower, w)),
    partlyKnown: [],
  };
  const ctx = castContext(knows);
  const bonusFor = (spell: Spell) => masteryBonus(sheet.progress, spell);
  const ask = $derived(askFor(chore));
  const doneToday = $derived(doneOn(sheet.tower, sheet.today()).includes(chore.id));

  let outcome = $state.raw<SpellOutcome | null>(null);
  let verdict = $state<{ verdict: ChoreVerdict; dust: number } | null>(null);
  /** Bumped to clear the pad for another try. */
  let tries = $state(0);

  function oncast(o: SpellOutcome) {
    outcome = o;
    verdict = sheet.chore(chore, o.result, o.runeGrades);
  }
  function again() {
    outcome = null;
    verdict = null;
    tries += 1;
  }
  const line = $derived(verdict ? fill(choreRules.lines[verdict.verdict], { dust: verdict.dust, ask }) : '');
</script>

<section class="chore" aria-label="Chore">
  <p class="text">{chore.text}</p>
  <p class="ask">
    Cast <strong>{ask}</strong>. Pays {choreRules.dustByBand.weak} to {choreRules.dustByBand.strong} ember dust
    by grade.
  </p>

  {#if outcome && verdict}
    <section class="verdict" aria-live="polite">
      {#if outcome.result.band !== 'fizzle'}
        <SpellSeal
          words={outcome.words}
          band={outcome.result.band}
          ink={outcome.ink}
          label="Your spell in its ring"
        />
      {/if}
      <p class="grade">
        <span class="name">{outcome.result.spell?.name ?? 'No spell'}</span>
        <span class="num">
          {#key outcome}<GradeCount grade={outcome.result.grade} band={outcome.result.band} />{/key}
        </span>
        <span class="band {outcome.result.band}">{bandLabel[outcome.result.band]}</span>
      </p>
      <p class="line"><span class="who">Maren:</span> {outcome.line.text}</p>
      <p class="line result" class:done={verdict.verdict === 'done'}>{line}</p>
    </section>
    {#if verdict.verdict === 'done' || verdict.verdict === 'already'}
      <button type="button" class="primary" onclick={ondone}>Back to the tower</button>
    {:else}
      <button type="button" class="primary" onclick={again}>Try again</button>
    {/if}
  {:else if doneToday}
    <p class="line">{choreRules.lines.already}</p>
    <button type="button" class="primary" onclick={ondone}>Back to the tower</button>
  {:else}
    {#key tries}<CastPad {ctx} {knows} {bonusFor} {oncast} />{/key}
  {/if}
</section>

<style>
  .chore {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  p {
    margin: 0;
  }
  .text,
  .line {
    font: 18px/1.45 var(--serif);
  }
  .ask {
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  .ask strong {
    color: var(--accent);
    font-weight: 600;
  }
  .verdict {
    display: grid;
    gap: 8px;
    justify-items: start;
  }
  .grade {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
  .grade .name {
    font: 600 22px var(--serif);
  }
  .grade .num {
    font: 600 22px var(--sans);
    font-variant-numeric: tabular-nums;
  }
  .band {
    font-size: 14px;
    padding: 2px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
  }
  .band.strong {
    color: var(--good);
    border-color: var(--good-line);
  }
  .band.weak {
    color: var(--warn);
    border-color: var(--warn-line);
  }
  .band.fizzle {
    color: var(--accent);
    border-color: var(--accent-deep);
  }
  .who {
    color: var(--accent);
  }
  .result.done {
    color: var(--good);
  }
  button {
    min-height: 52px;
    border-radius: 10px;
    border: 1px solid var(--accent);
    background: var(--accent-deep);
    color: var(--text);
    font: 600 16px var(--sans);
  }
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>
