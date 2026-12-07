<script lang="ts">
  // Practice wand (P4.S2 sample, D-020): swing the phone through each part of a spell, heart, then
  // vessel, then a mark if you like, and cast them through the same casting engine as runes. Each
  // swing is read and graded on the phone (src/game/wand.ts); this screen only captures motion and
  // shows results (GAME-02). No gyroscope? Drag on the pad instead.
  import { onDestroy } from 'svelte';
  import { band as bandOf } from '../engine/casting/index.ts';
  import { defaultWandSet, pathFromOrientation, tipTracker } from '../engine/wand/index.ts';
  import type { Gesture, PathPoint } from '../engine/wand/index.ts';
  import { castSwings, practiseSwing } from '../game/wand.ts';
  import type { SwingResult, WandSpell } from '../game/wand.ts';
  import { wandFaultName, wandMentor } from '../mentor/wand.ts';
  import SpellSeal from './SpellSeal.svelte';
  import WandTrail from './WandTrail.svelte';
  import { createWandSensor } from './wand-sensor.ts';
  import type { WandMode } from './wand-sensor.ts';

  let { onback }: { onback: () => void } = $props();

  const gestures = defaultWandSet.gestures;
  const title = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const bandLabel = { fizzle: 'Fizzles', weak: 'Weak', sound: 'Sound', strong: 'Strong' } as const;
  const slotOf: Record<string, string> = {
    ignis: 'heart',
    aqua: 'heart',
    lux: 'heart',
    sphaera: 'vessel',
    unda: 'vessel',
    murus: 'vessel',
    magna: 'mark',
  };

  let chosen: Gesture = $state.raw(gestures[0]);
  let replayGuide = $state(0);
  let mode = $state<WandMode | null>(null);
  let asking = $state(false);
  let swinging = $state(false);
  let live: PathPoint[] = $state.raw([]);
  let last = $state.raw<SwingResult | null>(null);
  let parts: SwingResult[] = $state.raw([]);
  let spell = $state.raw<WandSpell | null>(null);

  /** The wand's length: the phone is its handle, and the trail is where its tip goes (D-021). */
  const L = defaultWandSet.wandLengthCm;
  /** Centimetres of tip travel from the pad's centre to its edge. */
  const SPAN = 15;
  /** How much of the way to the newest reading the drawing moves each step: steadies the hand's
   * tremor and the sensor's noise on screen. Grading reads the swing as it was. */
  const EASE = 0.45;

  // The sensor fires faster than the screen draws, so the screen catches up once a frame.
  const sensor = createWandSensor(() => (fresh = true));
  let fresh = false;
  let frameId = 0;
  function frame() {
    frameId = requestAnimationFrame(frame);
    if (!fresh) return;
    fresh = false;
    if (sensor.recording()) follow();
    else point();
  }
  function startFrames() {
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(frame);
  }

  // While swinging: the tip's trail, from the pad's centre, each new sample eased in.
  let swingTip: ReturnType<typeof tipTracker> | null = null;
  let seen = 0;
  let trail: PathPoint[] = [];
  /** Where the trail starts on the pad: where the dot was, kept near the middle so the swing fits. */
  let from = { x: 0, y: 0 };
  function follow() {
    const samples = sensor.peek();
    if (samples.length === 0) return;
    if (!swingTip) {
      swingTip = tipTracker(samples[0], L);
      seen = 0;
      trail = [];
    }
    for (; seen < samples.length; seen++) {
      const p = swingTip(samples[seen]);
      const q = trail[trail.length - 1];
      trail.push(
        q ? { x: q.x + (p.x - q.x) * EASE, y: q.y + (p.y - q.y) * EASE, t: samples[seen].t } : { ...p, t: 0 },
      );
    }
    live = trail.slice();
  }

  /** Where the tip points between swings: a live check that the wand maps the right way round. At
   * the pad's edge the dot stays on the edge and the centre follows the wand, rather than jumping. */
  let aimTip: ReturnType<typeof tipTracker> | null = null;
  let shift = { x: 0, y: 0 };
  let aim: { x: number; y: number } | null = $state.raw(null);
  function point() {
    const now = sensor.now();
    if (!now) return;
    let p = aimTip?.(now);
    if (!aimTip || !p || p.away > 0.5) {
      aimTip = tipTracker(now, L);
      shift = { x: 0, y: 0 };
      p = aimTip(now);
      aim = null;
    }
    const edge = (v: number) => Math.max(-SPAN, Math.min(SPAN, v));
    const x = p.x - shift.x;
    const y = p.y - shift.y;
    shift = { x: shift.x + x - edge(x), y: shift.y + y - edge(y) };
    const to = { x: edge(x), y: edge(y) };
    aim = aim ? { x: aim.x + (to.x - aim.x) * EASE, y: aim.y + (to.y - aim.y) * EASE } : to;
  }
  /** A live point in pad units (0-100): a swing starts at the centre; a drag sits under the finger. */
  const onPad = (p: { x: number; y: number }) =>
    mode === 'drag'
      ? `${((p.x / (2 * SPAN)) * 100).toFixed(1)},${((-p.y / (2 * SPAN)) * 100).toFixed(1)}`
      : `${(50 + ((from.x + p.x) / SPAN) * 50).toFixed(1)},${(50 - ((from.y + p.y) / SPAN) * 50).toFixed(1)}`;
  onDestroy(() => {
    cancelAnimationFrame(frameId);
    sensor.close();
  });

  async function ready() {
    asking = true;
    mode = await sensor.ready();
    asking = false;
    if (mode === 'motion') startFrames();
  }
  function useDrag() {
    cancelAnimationFrame(frameId);
    sensor.close();
    mode = 'drag';
  }

  function begin() {
    if (spell) newSpell();
    last = null;
    live = [];
    swinging = true;
  }
  function finish(path: PathPoint[]) {
    swinging = false;
    if (path.length < 2) return;
    const r = practiseSwing(path);
    last = r;
    if (r.reading.cast) parts = [...parts, r];
  }

  // Motion: hold the button while swinging.
  function holdDown(e: PointerEvent) {
    if (swinging) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    begin();
    const near = (v: number) => Math.max(-SPAN / 2, Math.min(SPAN / 2, v));
    from = aim ? { x: near(aim.x), y: near(aim.y) } : { x: 0, y: 0 };
    swingTip = null;
    sensor.start();
  }
  function holdUp() {
    if (!swinging || mode !== 'motion') return;
    finish(pathFromOrientation(sensor.stop(), L));
    swingTip = null;
    aimTip = null;
  }

  // Drag: the pad is the canvas the tip draws on, 30 cm across.
  let pad: SVGSVGElement | undefined = $state();
  function at(e: PointerEvent): PathPoint {
    const r = pad!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 2 * SPAN,
      y: (-(e.clientY - r.top) / r.width) * 2 * SPAN,
      t: e.timeStamp,
    };
  }
  function dragDown(e: PointerEvent) {
    if (mode !== 'drag' || !pad) return;
    pad.setPointerCapture(e.pointerId);
    begin();
    live = [at(e)];
  }
  function dragMove(e: PointerEvent) {
    if (mode !== 'drag' || !swinging) return;
    live = [...live, at(e)];
  }
  function dragUp() {
    if (mode !== 'drag' || !swinging) return;
    finish(live);
  }

  function undo() {
    parts = parts.slice(0, -1);
    last = null;
  }
  function cast() {
    spell = castSwings(parts);
  }
  function newSpell() {
    parts = [];
    spell = null;
    last = null;
    live = [];
  }
  function pick(g: Gesture) {
    chosen = g;
    replayGuide++;
  }

  const lastFault = $derived(last?.reading.faults[0] ?? null);
  const shown = $derived(last?.gesture ?? chosen);
  const spellBand = $derived(spell ? spell.result.band : null);
</script>

<main>
  <header>
    <button type="button" class="back" onclick={onback} aria-label="Back to the title screen">‹ Back</button>
    <h1>Practice wand</h1>
  </header>

  <div class="moves" role="radiogroup" aria-label="Motion to watch">
    {#each gestures as g (g.word)}
      <button
        type="button"
        role="radio"
        aria-checked={chosen.word === g.word}
        aria-label="{title(g.word)}, {g.motion}"
        class:on={chosen.word === g.word}
        onclick={() => pick(g)}
      >
        <span class="w">{title(g.word)}</span>
        <span class="m">{g.motion}</span>
      </button>
    {/each}
  </div>

  <section class="brief">
    <button type="button" class="guide" onclick={() => replayGuide++} aria-label="Show {chosen.motion} again">
      <WandTrail
        gesture={chosen}
        play={replayGuide}
        label="How to swing {chosen.motion} for {title(chosen.word)}"
      />
    </button>
    <div>
      <p>
        <strong>{chosen.motion}</strong>, the {slotOf[chosen.word] ?? 'part'}
        {title(chosen.word)}. {chosen.hint}
      </p>
      <p class="tip">Swing the heart first, then the vessel, then Magna if you like. Then cast.</p>
    </div>
  </section>

  {#if mode === null || mode === 'denied'}
    <section class="ready">
      <p>
        Hold the phone as the handle of a wand: screen up, top pointing ahead. Picture the wand running on 30
        cm from the top edge, and turn your wrist to draw with its tip. Magus feels the motion on the phone;
        nothing is sent anywhere.
      </p>
      {#if mode === 'denied'}
        <p class="warn">
          Motion was not allowed. To allow it, close Magus fully, open it again and tap Ready wand. Or drag on
          a pad instead.
        </p>
      {/if}
      <div class="row">
        <button type="button" class="primary" onclick={ready} disabled={asking}>
          {asking ? 'Feeling for the wand…' : 'Ready wand'}
        </button>
        <button type="button" onclick={useDrag}>Drag instead</button>
      </div>
    </section>
  {:else}
    <svg
      class="pad"
      class:drag={mode === 'drag'}
      bind:this={pad}
      onpointerdown={dragDown}
      onpointermove={dragMove}
      onpointerup={dragUp}
      onpointercancel={dragUp}
      role="img"
      aria-label={mode === 'drag' ? 'Drag a motion here' : 'Your wand trail'}
    >
      <svg x="6%" y="6%" width="88%" height="88%" aria-hidden="true">
        {#if !swinging && last}
          <WandTrail
            gesture={last.gesture}
            trail={last.reading.trail}
            phase={lastFault?.code === 'wand-path' ? (lastFault.segment ?? null) : null}
            cost={lastFault?.cost ?? 0}
            label=""
          />
        {/if}
      </svg>
      <svg class="overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {#if swinging && live.length > 1}
          <polyline class="live" points={live.map(onPad).join(' ')} vector-effect="non-scaling-stroke" />
        {/if}
        {#if mode === 'motion' && !swinging && aim}
          <path class="cross" d="M50 46V54M46 50H54" vector-effect="non-scaling-stroke" />
          <circle class="aim" cx={50 + (aim.x / SPAN) * 50} cy={50 - (aim.y / SPAN) * 50} r="2.2" />
        {/if}
      </svg>
      {#if !swinging && !last}
        <text x="50%" y="58%">
          {mode === 'drag' ? `Drag ${chosen.motion} here` : 'The dot follows your wand'}
        </text>
      {/if}
    </svg>
    {#if last && !swinging}<p class="sr">Your trail over the ideal {last.gesture?.motion ?? 'motion'}</p>{/if}

    {#if mode === 'motion'}
      <button
        type="button"
        class="swing"
        class:held={swinging}
        onpointerdown={holdDown}
        onpointerup={holdUp}
        onpointercancel={holdUp}
        oncontextmenu={(e) => e.preventDefault()}
      >
        {swinging ? 'Swinging… let go to finish' : 'Hold to swing'}
      </button>
    {/if}
  {/if}

  {#if last && !spell}
    <section class="verdict" aria-live="polite">
      {#if last.gesture && last.grade !== null && last.band}
        <p class="grade">
          <span class="name">{last.gesture.motion}</span>
          <span class="word">{title(last.gesture.word)}</span>
          <span class="num">{last.grade}</span>
          <span class="band {last.band}">{bandLabel[last.band]}</span>
        </p>
      {/if}
      <p class="line"><span class="who">Maren:</span> {last.line.text}</p>
      {#if last.reading.faults.length > 0}
        <ul class="lost">
          {#each last.reading.faults as f, k (k)}
            <li>
              {wandFaultName(f.code)}{#if f.segment !== undefined}, {wandMentor.phases[f.segment]}{/if}
              <span class="cost">−{f.cost}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}

  {#if parts.length > 0}
    <section class="parts" aria-label="Spell so far">
      <ol>
        {#each parts as p, i (i)}
          <li class={bandOf(p.grade ?? 0)}>
            <span class="slot">{slotOf[p.gesture?.word ?? ''] ?? 'part'}</span>
            {p.gesture ? title(p.gesture.word) : '?'}
            <span class="num">{p.grade}</span>
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if spell}
    <section class="verdict spell" aria-live="polite">
      {#if spell.result.spell && spellBand}
        <SpellSeal
          words={parts.map((p) => p.gesture?.word ?? '')}
          band={spellBand}
          label="{spell.result.spell.name}, {bandLabel[spellBand]}"
        />
      {/if}
      <p class="grade">
        <span class="name">{spell.result.spell?.name ?? 'No spell'}</span>
        {#if !spell.result.fizzled || spell.result.fizzleReason === 'grade'}
          <span class="num">{spell.result.grade}</span>
        {/if}
        {#if spellBand}<span class="band {spellBand}">{bandLabel[spellBand]}</span>{/if}
      </p>
      <p class="line"><span class="who">Maren:</span> {spell.line.text}</p>
      {#if spell.result.spell}
        <p class="stats">Potency {spell.result.potency} · Mana {spell.result.mana}</p>
      {/if}
      {#if spell.result.faults.length > 0}
        <ul class="lost">
          {#each spell.result.faults as f, k (k)}
            <li>
              {title(f.word)}: {wandFaultName(
                f.code,
              )}{#if f.code !== 'spell-order' && f.segment !== undefined}, {wandMentor.phases[f.segment]}{/if}
              <span class="cost">−{f.cost}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}

  <div class="actions">
    {#if spell}
      <button type="button" class="primary" onclick={newSpell}>New spell</button>
    {:else}
      <button type="button" onclick={undo} disabled={parts.length === 0 || swinging}>Undo last</button>
      <button type="button" class="primary" onclick={cast} disabled={parts.length === 0 || swinging}>
        Cast spell
      </button>
    {/if}
  </div>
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
  .moves {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .moves button {
    display: grid;
    padding: 4px 2px;
    line-height: 1.2;
  }
  .moves .w {
    font-size: 15px;
  }
  .moves .m {
    font-size: 12px;
    color: var(--muted);
  }
  .moves button.on {
    border-color: var(--accent);
    color: var(--accent);
  }
  .moves button.on .m {
    color: var(--accent);
  }
  .brief {
    display: grid;
    grid-template-columns: 116px 1fr;
    gap: 12px;
    align-items: center;
  }
  .brief .guide {
    width: 116px;
    height: 116px;
    padding: 10px;
    border-radius: 12px;
  }
  .brief p,
  .ready p {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  .brief strong {
    color: var(--text);
  }
  .brief .tip {
    margin-top: 6px;
    font-size: 14px;
  }
  .ready {
    display: grid;
    gap: 10px;
    padding: 14px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface);
  }
  .ready .warn {
    color: var(--warn);
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .row button {
    flex: 1;
  }
  .pad {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
    touch-action: none;
    user-select: none;
  }
  .overlay {
    overflow: visible;
  }
  .live {
    fill: none;
    stroke: var(--text);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .cross {
    stroke: var(--muted);
    stroke-width: 1;
  }
  .aim {
    fill: var(--accent);
  }
  .pad text {
    fill: var(--muted);
    font: 16px var(--sans);
    text-anchor: middle;
    dominant-baseline: middle;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .swing {
    min-height: 72px;
    border-radius: 999px;
    border: 2px solid var(--accent);
    background: var(--accent-deep);
    font: 600 18px var(--sans);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .swing.held {
    background: var(--accent);
    color: var(--bg);
    box-shadow: 0 0 24px var(--glow);
  }
  .verdict p {
    margin: 0 0 8px;
  }
  .grade {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 10px;
  }
  .grade .name {
    font: 600 22px var(--serif);
  }
  .grade .word {
    color: var(--muted);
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
  .line {
    font: 18px/1.45 var(--serif);
  }
  .who {
    color: var(--accent);
  }
  .stats {
    color: var(--muted);
    font-size: 15px;
  }
  .lost {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 15px;
    color: var(--muted);
  }
  .lost li {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    border-top: 1px solid var(--line);
  }
  .cost {
    color: var(--warn);
    font-variant-numeric: tabular-nums;
  }
  .parts ol {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .parts li {
    padding: 4px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    font-size: 15px;
  }
  .parts .slot {
    color: var(--muted);
    font-size: 12px;
    margin-right: 4px;
  }
  .parts .num {
    font-variant-numeric: tabular-nums;
    margin-left: 4px;
  }
  .parts li.strong {
    border-color: var(--good-line);
  }
  .parts li.weak,
  .parts li.fizzle {
    border-color: var(--warn-line);
  }
  .actions {
    display: flex;
    gap: 10px;
    margin-top: auto;
  }
  .actions button {
    flex: 1;
    min-height: 52px;
  }
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
  .primary:disabled {
    /* A disabled primary button drops its gold edge so it no longer looks ready (P5.S1). */
    background: var(--surface);
    border-color: var(--line);
  }
</style>
