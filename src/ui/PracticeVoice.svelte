<script lang="ts">
  // Practice voice (P4.S1, D-022): teach each word in your own voice, then speak a spell.
  // The rules run in speak() and the voice engine; this screen only listens and shows the result
  // (GAME-02). Sound stays on the phone: only each word's sound pattern is kept, never the audio.
  import { defaultLexicon } from '../engine/casting/index.ts';
  import type { Band, Fault } from '../engine/casting/index.ts';
  import { compareTakes, defaultVoiceSet, learn } from '../engine/voice/index.ts';
  import type { Recording, TakesMatch, VoicePrint } from '../engine/voice/index.ts';
  import { speak } from '../game/voice.ts';
  import type { VoiceResult } from '../game/voice.ts';
  import { loadPrints, setPrintsAside, writePrints } from '../game/voiceprints.ts';
  import PointsList from './PointsList.svelte';
  import SpellSeal from './SpellSeal.svelte';
  import VoiceTrace from './VoiceTrace.svelte';
  import { listen } from './voice/mic.ts';
  import type { Mic } from './voice/mic.ts';

  let { onback }: { onback: () => void } = $props();

  const set = defaultVoiceSet;
  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;
  const name = (id: string) => defaultLexicon.words.get(id)?.name ?? id;
  const slotOf = (id: string) => defaultLexicon.words.get(id)?.slot;
  const examples = ['Ignis Sphaera', 'Aqua Unda', 'Lux Murus', 'Ignis Sphaera Magna'];

  function store() {
    try {
      return localStorage;
    } catch {
      return null;
    }
  }
  const phone = store();
  const loaded = phone ? loadPrints(phone, set.rulesVersion) : { ok: true as const, prints: [] };
  let prints: VoicePrint[] = $state.raw(loaded.ok ? loaded.prints : []);
  let unreadable = $state(!loaded.ok);

  /** What the mic is doing: idle, or listening for a take of a word, or for a cast. */
  let listening: { kind: 'take'; word: string; take: number } | { kind: 'cast' } | null = $state(null);
  let takes: Recording[] = [];
  let level = $state(0);
  let notice: string | null = $state(null);
  let result = $state.raw<VoiceResult | null>(null);
  let forgetArmed = $state(false);
  let mic: Mic | null = null;
  /** The word just taught, with its two takes laid over each other (P4.S3). */
  let learnt = $state.raw<{ word: string; match: TakesMatch } | null>(null);

  // The live voice while listening (P4.S3): the loudest block in each 20 ms, the last 4 s shown.
  const LIVE_BUCKET_MS = 20;
  const LIVE_SHOWN = 200;
  let live = $state.raw<number[]>([]);
  let bucketAt = -1;
  let bucketMax = -Infinity;
  const liveShown = $derived([
    ...new Array(Math.max(0, LIVE_SHOWN - live.length)).fill(-80),
    ...live.slice(-LIVE_SHOWN),
  ]);

  // Match colours: a frame up to the free ratio sounds like your own takes; past halfway to "not heard", poor.
  const good = set.clarity.freeRatio;
  const poor = (set.clarity.freeRatio + set.clarity.rejectRatio) / 2;

  const taught = $derived(new Set(prints.map((p) => p.word)));
  const canCast = $derived(
    prints.some((p) => slotOf(p.word) === 'element') && prints.some((p) => slotOf(p.word) === 'form'),
  );

  // Ends a take by itself once the player has spoken and then been quiet a while (or after 6 s).
  const QUIET_MS = 800;
  const MAX_MS = 6000;
  let floor = Infinity;
  let peak = -Infinity;
  let heardAt = -1;
  let quietSince = -1;
  let startedAt = 0;

  function onLevel(db: number) {
    const t = performance.now();
    if (startedAt < 0) startedAt = t; // time from the first sound block, not the tap: the mic takes a moment to open
    // The room's level from the first 200 ms; blocks of pure zeros while the mic opens don't count.
    if (t - startedAt < 200 && db > -95) floor = Math.min(floor, db);
    peak = Math.max(peak, db);
    level = Math.max(0, Math.min(1, (db + 70) / 55));
    if (bucketAt < 0) bucketAt = t;
    bucketMax = Math.max(bucketMax, db);
    if (t - bucketAt >= LIVE_BUCKET_MS) {
      live = [...live.slice(-LIVE_SHOWN + 1), bucketMax];
      bucketAt = t;
      bucketMax = -Infinity;
    }
    const loud = db > floor + 15 && db > peak - 30;
    if (loud) {
      heardAt = t;
      quietSince = -1;
    } else if (heardAt > 0 && quietSince < 0) quietSince = t;
    if ((heardAt > 0 && quietSince > 0 && t - quietSince > QUIET_MS) || t - startedAt > MAX_MS) void finish();
  }

  async function start(next: NonNullable<typeof listening>) {
    if (listening) return;
    notice = null;
    result = null;
    learnt = null;
    live = [];
    bucketAt = -1;
    bucketMax = -Infinity;
    floor = Infinity;
    peak = -Infinity;
    heardAt = -1;
    quietSince = -1;
    startedAt = -1;
    listening = next;
    try {
      mic = await listen(onLevel);
    } catch (e) {
      listening = null;
      const why = (e as Error).message;
      notice =
        why === 'denied'
          ? 'The microphone is blocked. Allow it for this app in your browser or phone settings, then try again.'
          : why === 'unsupported'
            ? 'This browser cannot listen to the microphone. Try Chrome on Android or Safari on iPhone.'
            : 'The microphone could not start. Close other apps using it and try again.';
    }
  }

  async function finish() {
    const m = mic;
    const was = listening;
    if (!m || !was) return;
    mic = null;
    const rec = await m.stop();
    listening = null;
    level = 0;
    if (was.kind === 'cast') {
      result = speak(rec, prints, set);
      return;
    }
    takes = [...takes.slice(0, was.take), rec];
    if (takes.length < set.takes) {
      void start({ kind: 'take', word: was.word, take: takes.length });
      notice = `Good. Say ${name(was.word)} once more.`;
      return;
    }
    const made = learn(was.word, takes, set);
    takes = [];
    if (!made.ok) {
      notice = `I heard nothing on take ${made.take + 1} of ${name(was.word)}. Tap Teach and say it again, closer.`;
      return;
    }
    prints = [...prints.filter((p) => p.word !== was.word), made.print];
    if (phone && !unreadable) writePrints(phone, prints, set.rulesVersion);
    const match = compareTakes(made.print, prints, set);
    learnt = match ? { word: was.word, match } : null;
    notice = `${name(was.word)} learnt.`;
  }

  function teach(word: string) {
    takes = [];
    void start({ kind: 'take', word, take: 0 });
    notice = `Say ${name(word)}.`;
  }

  function forget() {
    if (!forgetArmed) {
      forgetArmed = true;
      return;
    }
    forgetArmed = false;
    prints = [];
    if (phone) writePrints(phone, [], set.rulesVersion);
    notice = 'Your voice prints are gone from this phone.';
  }

  function startFresh() {
    if (phone) setPrintsAside(phone);
    unreadable = false;
    prints = [];
  }

  const spellWords = $derived.by(() => {
    const s = result?.result?.spell;
    return s ? [s.element, s.form, s.target, s.power].filter((w): w is string => !!w) : [];
  });
  const band: Band | null = $derived(result?.result?.band ?? null);

  /** The cast laid out for VoiceTrace: every frame in view, with the taught voice and the match inside each word. */
  const castView = $derived.by(() => {
    const h = result?.heard;
    if (!h?.view) return null;
    const [a, b] = h.view;
    const taughtAt: (number | null)[] = new Array(b - a + 1).fill(null);
    const fitAt: (number | null)[] = new Array(b - a + 1).fill(null);
    for (const w of h.words)
      w.trace.fit.forEach((f, k) => {
        const i = w.from + k - a;
        if (i < 0 || i >= fitAt.length) return;
        fitAt[i] = f;
        taughtAt[i] = w.trace.taught[k];
      });
    return {
      level: h.level.slice(a, b + 1),
      taught: taughtAt,
      fit: fitAt,
      bands: h.words.map((w) => ({ from: w.from - a, to: w.to - a, text: name(w.word) })),
    };
  });
  const syllable = (f: Fault) => {
    const w = set.words.find((x) => x.id === f.word);
    return `"${w?.syllables[f.segment ?? 0] ?? ''}"`;
  };
</script>

<main>
  <header>
    <button type="button" class="back" onclick={onback} aria-label="Back to the title screen">‹ Back</button>
    <h1>Practice voice</h1>
  </header>

  <p class="privacy">
    Your voice stays on this phone. Nothing is recorded or sent; only the sound pattern of each word you teach
    is kept here.
  </p>

  {#if unreadable}
    <p class="alert" role="alert">
      Your saved voice prints could not be read. Start fresh to teach your voice again; the old ones are kept
      aside.
      <button type="button" onclick={startFresh}>Start fresh</button>
    </p>
  {/if}

  <section aria-labelledby="teach-h">
    <h2 id="teach-h">1. Teach your voice</h2>
    <p class="tip">Tap Teach and say the word; say it again when asked. It stops by itself when you pause.</p>
    {#if listening?.kind === 'take'}
      <VoiceTrace level={liveShown} {good} {poor} label="Your voice as you speak" />
    {:else if learnt}
      <div class="takes">
        <p class="score">
          <span>{name(learnt.word)}: your two takes match</span>
          <span class="num">{learnt.match.score}</span>
        </p>
        <VoiceTrace
          level={learnt.match.trace.level}
          taught={learnt.match.trace.taught}
          fit={learnt.match.trace.fit}
          {good}
          {poor}
          label="Your first take, with the second laid over it"
        />
        <p class="syllables">
          {#each learnt.match.syllables as x, i (i)}<span class="syl" class:low={x.score < 80}>
              {x.text} <b>{x.score}</b>
            </span>{/each}
        </p>
        <p class="key">
          Shaded: first take. Dashed: second take. Line colour: green matches, gold drifts, orange differs.
        </p>
      </div>
    {/if}
    <ul class="words">
      {#each set.words as w (w.id)}
        {@const now = listening?.kind === 'take' && listening.word === w.id}
        <li class:taught={taught.has(w.id)}>
          <span class="word">{name(w.id)}</span>
          <span class="say">{w.say}</span>
          <button
            type="button"
            onclick={() => teach(w.id)}
            disabled={listening !== null}
            aria-label="{taught.has(w.id) ? 'Teach again' : 'Teach'} {name(w.id)}"
          >
            {#if now && listening?.kind === 'take'}Take {listening.take +
                1}…{:else if taught.has(w.id)}Again{:else}Teach{/if}
          </button>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="cast-h">
    <h2 id="cast-h">2. Speak a spell</h2>
    <p class="tip">
      Heart, then vessel, then any mark, in one breath: {examples.join(', ')}.
    </p>
    {#if listening?.kind === 'cast'}
      <VoiceTrace level={liveShown} {good} {poor} label="Your voice as you speak" />
    {/if}
    <button
      type="button"
      class="speak"
      class:on={listening?.kind === 'cast'}
      style="--level: {level}"
      onclick={() => (listening?.kind === 'cast' ? finish() : start({ kind: 'cast' }))}
      disabled={!canCast || (listening !== null && listening.kind !== 'cast')}
    >
      {#if listening?.kind === 'cast'}Listening… tap to finish{:else}Speak{/if}
    </button>
    {#if !canCast}<p class="tip">Teach at least one element and one form first.</p>{/if}
  </section>

  {#if notice}<p class="notice" aria-live="polite">{notice}</p>{/if}

  {#if result}
    <section class="verdict" aria-live="polite">
      {#if result.heard.words.length > 0}
        <p class="heard">
          Heard: {#each result.heard.words as w, i (i)}<span class="chip">{name(w.word)}</span>{/each}
        </p>
      {/if}
      {#if result.result?.spell && band}
        <SpellSeal words={spellWords} {band} label="{result.result.spell.name}, {bandLabel[band]}" />
        <p class="grade">
          <span class="name">{result.result.spell.name}</span>
          <span class="num">{result.result.grade}</span>
          <span class="band {band}">{bandLabel[band]}</span>
        </p>
      {/if}
      <p class="line"><span class="who">Maren:</span> {result.line.text}</p>
      {#if castView}
        <VoiceTrace
          level={castView.level}
          taught={castView.taught}
          fit={castView.fit}
          bands={castView.bands}
          {good}
          {poor}
          label="Your spell over time, with each taught word laid over it"
        />
        <ul class="matches">
          {#each result.heard.words as w, i (i)}
            <li>
              <span class="word">{name(w.word)}</span>
              {#if result.heard.cast[i]}<span class="num">{result.heard.cast[i].grade}</span>{/if}
              <span class="syllables">
                {#each w.syllables as x, k (k)}<span class="syl" class:low={x.score < 80}>
                    {x.text} <b>{x.score}</b>
                  </span>{/each}
              </span>
            </li>
          {/each}
        </ul>
        <p class="key">
          Shaded: your voice. Dashed: how you taught each word. Line colour: green matches, gold drifts,
          orange differs. Syllable numbers are how closely each part matched.
        </p>
      {/if}
      {#if result.result && result.heard.cast.length > 0}
        <PointsList
          runes={result.heard.cast.map((c) => ({ name: name(c.word), grade: c.grade }))}
          faults={result.result.faults}
          unit="word"
          part={syllable}
        />
      {/if}
    </section>
  {/if}

  {#if prints.length > 0}
    <button type="button" class="forget" onclick={forget}>
      {forgetArmed ? 'Tap again to forget your voice' : 'Forget my voice'}
    </button>
  {/if}
</main>

<style>
  main {
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
      max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
    display: flex;
    flex-direction: column;
    gap: 14px;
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
    font: 600 19px/1.2 var(--serif);
  }
  p {
    margin: 0;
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
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  button:disabled {
    opacity: 0.5;
  }
  .back {
    padding: 0 10px;
    border-color: transparent;
    background: none;
    color: var(--accent);
  }
  .privacy,
  .tip {
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  .tip {
    margin-bottom: 8px;
  }
  .alert {
    display: grid;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid var(--warn-line);
    border-radius: 10px;
    color: var(--warn);
  }
  .words {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 6px;
  }
  .words li {
    display: grid;
    grid-template-columns: 5.5em 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 4px 4px 4px 12px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--surface);
  }
  .words li.taught {
    border-color: var(--ring);
  }
  .words .word {
    font: 600 17px var(--serif);
  }
  .words li.taught .word {
    color: var(--accent);
  }
  .words .say {
    color: var(--muted);
    font-size: 15px;
  }
  .words button {
    min-width: 84px;
    padding: 0 12px;
  }
  .speak {
    width: 100%;
    min-height: 64px;
    border-color: var(--accent);
    background: var(--accent-deep);
    font: 600 19px var(--sans);
  }
  .speak:disabled {
    background: var(--surface);
    border-color: var(--line);
  }
  .speak.on {
    box-shadow: 0 0 calc(6px + 30px * var(--level)) calc(2px * var(--level)) var(--glow);
  }
  .notice {
    color: var(--accent);
  }
  .heard {
    color: var(--muted);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .chip {
    padding: 2px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
    color: var(--text);
    font-size: 15px;
  }
  .verdict {
    display: grid;
    gap: 8px;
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
  .band.sound {
    color: var(--text);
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
    font: 18px/1.45 var(--serif);
  }
  .who {
    color: var(--accent);
  }
  .takes {
    display: grid;
    gap: 6px;
    margin-bottom: 8px;
  }
  .score {
    display: flex;
    justify-content: space-between;
    color: var(--text);
  }
  .num {
    font: 600 17px var(--sans);
    font-variant-numeric: tabular-nums;
  }
  .syllables {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .syl {
    padding: 1px 8px;
    border-radius: 999px;
    border: 1px solid var(--good-line);
    color: var(--muted);
    font-size: 14px;
  }
  .syl b {
    color: var(--good);
    font-weight: 600;
  }
  .syl.low {
    border-color: var(--warn-line);
  }
  .syl.low b {
    color: var(--warn);
  }
  .key {
    color: var(--muted);
    font-size: 13px;
    line-height: 1.4;
  }
  .matches {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 6px;
  }
  .matches li {
    display: grid;
    grid-template-columns: 5.5em 2.5em 1fr;
    align-items: center;
    gap: 8px;
  }
  .matches .word {
    font: 600 16px var(--serif);
  }
  .forget {
    margin-top: auto;
    align-self: center;
    border-color: transparent;
    background: none;
    color: var(--muted);
    font-size: 15px;
  }
</style>
