<script lang="ts">
  // The mage sheet (P1.S6): Precision, level and XP, mastery ranks, and the Lux-at-dusk ritual.
  // Every number comes from src/game (progress, dusk); this screen only shows them, reads the
  // phone's place when the player asks, and hands dusk casts to the sheet (GAME-02).
  import { defaultLexicon } from '../engine/casting/index.ts';
  import { duskWindow, localDay } from '../game/dusk.ts';
  import type { DuskVerdict } from '../game/dusk.ts';
  import { castContext, prologue } from '../game/prologue.ts';
  import type { SpellOutcome } from '../game/prologue.ts';
  import type { Rank } from '../game/progress.ts';
  import { fill, levelOf, masteryBonus, masteryTable, precision, progressRules } from '../game/progress.ts';
  import CastPad from './CastPad.svelte';
  import { now, sheet } from './sheet.svelte.ts';

  let { onback }: { onback: () => void } = $props();

  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;
  // The dusk spell uses what the player knows at the start of the Prologue (Lux and Sphaera).
  const knows = prologue.start;
  const ctx = castContext(knows);

  let t = $state(now());
  $effect(() => {
    const id = setInterval(() => (t = now()), 30_000);
    return () => clearInterval(id);
  });

  const p = $derived(sheet.progress);
  const prec = $derived(precision(p));
  const lvl = $derived(levelOf(p.xp));
  const spells = $derived(masteryTable(p, defaultLexicon));
  const win = $derived(duskWindow(sheet.save.dusk, t));
  const keptToday = $derived(p.dusk.lastDay === localDay(t));
  const isOpen = $derived(win !== null && t.ms >= win.opens && t.ms <= win.closes);

  const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  let casting = $state(false);
  let outcome: SpellOutcome | null = $state.raw(null);
  let verdict: DuskVerdict | null = $state(null);
  let placeNote = $state('');
  let timeText = $state('18:00');

  function onDuskCast(o: SpellOutcome) {
    outcome = o;
    verdict = sheet.duskCast(o.result, o.runeGrades);
    t = now();
  }
  const verdictText = $derived(
    verdict
      ? fill(progressRules.dusk.text[verdict], {
          xp: progressRules.dusk.xp,
          opens: win ? clock(win.opens) : '',
          closes: win ? clock(win.closes) : '',
        })
      : '',
  );

  function usePlace() {
    if (!('geolocation' in navigator)) {
      placeNote = 'This phone cannot share its place here. Set a time instead.';
      return;
    }
    placeNote = 'Asking the phone…';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        sheet.setDuskPlace(pos.coords.latitude, pos.coords.longitude);
        placeNote = '';
        t = now();
      },
      () => (placeNote = 'The phone did not share its place. Set a time instead.'),
      { enableHighAccuracy: false, maximumAge: 86_400_000, timeout: 20_000 },
    );
  }
  function useTime() {
    const m = /^(\d{1,2}):(\d{2})$/.exec(timeText);
    if (!m || +m[1] > 23 || +m[2] > 59) return;
    sheet.setDuskTime(+m[1] * 60 + +m[2]);
    t = now();
  }
  function rankNote(r: Rank): string {
    const parts = [`${r.count} Strong`];
    if (r.bonus > 0) parts.push(`+${Math.round(r.bonus * 100)}% potency`);
    if (r.next) parts.push(`${r.next.strong - r.count} more to ${r.next.name}`);
    return parts.join(' · ');
  }
  const bonusFor = (spell: Parameters<typeof masteryBonus>[1]) => masteryBonus(sheet.progress, spell);
</script>

<main>
  <header>
    <button type="button" class="back" onclick={onback} aria-label="Back to the title screen">‹ Back</button>
    <h1>Mage sheet</h1>
  </header>

  {#if sheet.problem}
    <section class="problem" role="alert">
      <p>Your saved sheet could not be read: {sheet.problem}. Nothing is being saved until you choose.</p>
      <button type="button" class="primary wide" onclick={() => sheet.startFresh()}>
        Start a fresh sheet (the old save is kept aside)
      </button>
    </section>
  {/if}

  <section class="card stat" aria-label="Precision">
    <h2>Precision</h2>
    {#if prec !== null}<p class="big">{prec}</p>{/if}
    <p class="note">
      {#if prec === null}
        Trace a rune to begin. Precision is the average grade of your latest runes.
      {:else}
        Average grade of your last {p.recent.length} rune{p.recent.length === 1 ? '' : 's'} (up to
        {progressRules.precisionWindow}). {p.runes} traced in all.
      {/if}
    </p>
  </section>

  <section class="card" aria-label="Level">
    <h2>Level {lvl.level}</h2>
    <div
      class="bar"
      role="progressbar"
      aria-label="XP toward the next level"
      aria-valuemin="0"
      aria-valuemax={lvl.needs}
      aria-valuenow={lvl.into}
    >
      <span style:width="{(100 * lvl.into) / lvl.needs}%"></span>
    </div>
    <p class="note">{lvl.into} of {lvl.needs} XP to level {lvl.level + 1} · {p.xp} XP in all</p>
    <p class="note">XP comes from every cast, by its band, from scenes the first time, and from dusk.</p>
  </section>

  <section class="card" aria-label="Mastery">
    <h2>Mastery</h2>
    <p class="note">
      Strong casts (90 and up) of a spell raise its rank; each rank makes that spell stronger.
    </p>
    <ul class="mastery">
      {#each spells as s (s.key)}
        <li>
          <span class="spell">{s.name}</span>
          <span class="rank" class:up={s.rank.count > 0}>{s.rank.name}</span>
          <span class="small">{rankNote(s.rank)}</span>
        </li>
      {/each}
    </ul>
  </section>

  <section class="card dusk" aria-label="Lux at dusk">
    <h2>Lux at dusk</h2>
    <p class="note">
      Once a day, cast a Lux spell within {progressRules.dusk.windowMinutes} minutes of sunset for
      {progressRules.dusk.xp} XP. A missed day costs nothing.
    </p>
    <p class="today">
      {#if keptToday}
        <strong>Kept today.</strong>
      {:else if win === null && sheet.save.dusk}
        No sunset where you are today.
      {:else if win}
        Today's dusk {clock(win.sunset)} · window {clock(win.opens)} to {clock(win.closes)}{#if isOpen}
          · <strong>open now</strong>{/if}
      {:else}
        Set your dusk below to begin.
      {/if}
      <br /><span class="small">Dusks kept: {p.dusk.kept}</span>
    </p>

    <details open={!sheet.save.dusk}>
      <summary>
        Where dusk comes from{sheet.save.dusk
          ? sheet.save.dusk.kind === 'place'
            ? ': your place'
            : ': a set time'
          : ''}
      </summary>
      <button type="button" class="wide" onclick={usePlace}>Use my place for sunset</button>
      <p class="small">Rounded to about 11 km and kept only on this phone.</p>
      {#if placeNote}<p class="small">{placeNote}</p>{/if}
      <div class="time">
        <label for="dusk-time">Or my own dusk time</label>
        <input id="dusk-time" type="time" bind:value={timeText} />
        <button type="button" onclick={useTime}>Set</button>
      </div>
    </details>

    {#if outcome}
      <section class="verdict" aria-live="polite">
        <p class="grade">
          <span class="name">{outcome.result.spell?.name ?? 'No spell'}</span>
          <span class="num">{outcome.result.grade}</span>
          <span class="band {outcome.result.band}">{bandLabel[outcome.result.band]}</span>
        </p>
        <p class="line"><span class="who">Maren:</span> {outcome.line.text}</p>
        <p class="line">{verdictText}</p>
      </section>
    {/if}
    {#if casting}
      <CastPad {ctx} {knows} {bonusFor} oncast={onDuskCast} />
    {:else}
      <button type="button" class="primary wide" onclick={() => (casting = true)}>Cast Lux</button>
    {/if}
  </section>
</main>

<style>
  main {
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
      max(24px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h1 {
    margin: 0;
    font: 600 26px/1.1 var(--serif);
  }
  h2 {
    margin: 0 0 4px;
    font: 600 20px var(--serif);
    color: var(--accent);
  }
  .card {
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: linear-gradient(180deg, var(--surface), var(--bg));
  }
  .stat {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-areas: 'h big' 'note note';
    align-items: center;
    gap: 0 12px;
  }
  .stat h2 {
    grid-area: h;
  }
  .big {
    grid-area: big;
    margin: 0;
    text-align: right;
    font: 600 44px/1 var(--sans);
    font-variant-numeric: tabular-nums;
  }
  .stat .note {
    grid-area: note;
  }
  .note {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  .small {
    color: var(--muted);
    font-size: 13px;
  }
  .bar {
    height: 10px;
    margin-top: 6px;
    border-radius: 5px;
    background: var(--line);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--accent);
  }
  .mastery {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
  }
  .mastery li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0 8px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
  }
  .mastery .small {
    grid-column: 1 / -1;
  }
  .spell {
    font: 600 17px var(--serif);
  }
  .rank {
    font-size: 13px;
    padding: 1px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
    color: var(--muted);
  }
  .rank.up {
    color: var(--good);
    border-color: var(--good-line);
  }
  .today {
    margin: 10px 0;
  }
  .dusk details {
    margin-bottom: 10px;
    color: var(--muted);
  }
  summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
  }
  .time {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }
  .time label {
    flex-basis: 100%;
    font-size: 15px;
  }
  input {
    min-height: 44px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
    font: inherit;
  }
  .problem {
    padding: 12px;
    border: 1px solid var(--accent);
    border-radius: 12px;
  }
  .problem p {
    margin: 0 0 8px;
  }
  button {
    min-height: 44px;
    padding: 0 16px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--text);
    font: inherit;
  }
  button:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .back {
    padding: 0 10px;
    border-color: transparent;
    background: none;
    color: var(--accent);
  }
  .wide {
    width: 100%;
    min-height: 52px;
  }
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
  .verdict {
    margin-bottom: 10px;
  }
  .verdict p {
    margin: 0 0 8px;
  }
  .grade {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 10px;
  }
  .grade .name {
    font: 600 20px var(--serif);
  }
  .grade .num {
    font: 600 20px var(--sans);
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
  .line {
    font: 17px/1.45 var(--serif);
  }
  .who {
    color: var(--accent);
  }
</style>
