<script lang="ts">
  // A lesson in a tower room (P6.S2, D-024): Maren introduces a word, the player traces it until
  // enough traces count, and the word is learned. Whether a trace counts is decided in
  // src/game/tower.ts; this screen only keeps the tally of this visit and shows Maren's lines.
  import type { Band } from '../engine/casting/index.ts';
  import type { PracticeResult } from '../game/practice.ts';
  import { fill } from '../game/progress.ts';
  import { counts } from '../game/tower.ts';
  import type { Lesson } from '../game/tower.ts';
  import Practice from './Practice.svelte';
  import SpellSeal from './SpellSeal.svelte';
  import { sheet } from './sheet.svelte.ts';

  let { lesson, onbook }: { lesson: Lesson; onbook: () => void } = $props();

  const bandName: Record<Band, string> = {
    fizzle: 'a fizzle',
    weak: 'Weak',
    sound: 'Sound',
    strong: 'Strong',
  };
  let good = $state(0);
  let line = $state('');
  const learned = $derived(sheet.tower.learned.includes(lesson.word));

  function onresult(r: PracticeResult) {
    if (!r.band) {
      line = '';
      return;
    }
    if (!counts(lesson, r.band)) {
      line = fill(lesson.again, { band: bandName[r.band] });
      return;
    }
    good += 1;
    if (good >= lesson.traces) sheet.learn(lesson.word);
    else line = fill(lesson.good, { left: lesson.traces - good });
  }
</script>

<section class="lesson" aria-label="Lesson">
  <p class="maren"><span class="who">Maren:</span> {learned ? lesson.done : lesson.intro}</p>
  {#if learned}
    <div class="seal">
      <SpellSeal words={[lesson.word]} band="strong" label="The learned rune in its lit ring" />
    </div>
    <button type="button" class="primary" onclick={onbook}>Open the spell book</button>
  {:else}
    <div class="tally" role="status">
      <span class="dots" aria-hidden="true">
        {#each { length: lesson.traces } as _, i (i)}<span class="dot" class:on={i < good}></span>{/each}
      </span>
      <span>{good} of {lesson.traces} good traces</span>
    </div>
    {#if line}<p class="maren"><span class="who">Maren:</span> {line}</p>{/if}
    <Practice words={[lesson.word]} {onresult} />
  {/if}
</section>

<style>
  .lesson {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .maren {
    margin: 0;
    font: 18px/1.45 var(--serif);
  }
  .who {
    color: var(--accent);
  }
  .seal {
    display: grid;
    place-items: center;
    padding: 8px 0;
  }
  .tally {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--muted);
    font-size: 15px;
  }
  .dots {
    display: flex;
    gap: 6px;
  }
  .dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 1px solid var(--ring);
  }
  .dot.on {
    background: var(--accent);
    box-shadow: 0 0 6px var(--glow);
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
