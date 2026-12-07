<script lang="ts">
  // A voice over time (P4.S3): the loudness of what was said, the taught take laid over it where
  // they were matched, and the match coloured frame by frame. Shows a result only (GAME-02).
  let {
    level,
    taught = [],
    fit = [],
    bands = [],
    good,
    poor,
    label,
  }: {
    /** Loudness in dB per frame, 10 ms apart. */
    level: readonly number[];
    /** The taught take's loudness at each frame, or null where nothing was matched. */
    taught?: readonly (number | null)[];
    /** Match ratio per frame, or null where nothing was matched. */
    fit?: readonly (number | null)[];
    /** Spans to mark under the trace, such as words. */
    bands?: readonly { from: number; to: number; text: string }[];
    /** Ratios up to `good` show as a good match; over `poor`, as a poor one. */
    good: number;
    poor: number;
    label: string;
  } = $props();

  const H = 60;
  const y = (db: number) => (H - Math.max(0, Math.min(1, (db + 70) / 60)) * (H - 4)).toFixed(1);
  const n = $derived(Math.max(2, level.length));
  const area = $derived(
    `M0 ${H}` + level.map((v, i) => `L${i} ${y(v)}`).join('') + `L${level.length - 1} ${H}Z`,
  );

  /** The top of the voice, for a live trace with nothing to match yet. */
  const top = $derived(level.map((v, i) => `${i ? 'L' : 'M'}${i} ${y(v)}`).join(''));

  /** Runs of the same colour along the top of the voice. */
  const runs = $derived.by(() => {
    const out: { kind: string; d: string }[] = [];
    let kind = '';
    let d = '';
    level.forEach((v, i) => {
      const f = fit[i];
      const k = f === null || f === undefined ? '' : f <= good ? 'good' : f <= poor ? 'fair' : 'poor';
      if (k !== kind) {
        if (kind && d) out.push({ kind, d });
        kind = k;
        d = i > 0 ? `M${i - 1} ${y(level[i - 1])}L${i} ${y(v)}` : `M${i} ${y(v)}`;
      } else d += `L${i} ${y(v)}`;
    });
    if (kind && d) out.push({ kind, d });
    return out;
  });

  /** The taught voice, broken where nothing was matched. */
  const taughtPath = $derived(
    taught
      .map((v, i) => (v === null ? '' : `${i > 0 && taught[i - 1] !== null ? 'L' : 'M'}${i} ${y(v)}`))
      .join(''),
  );
</script>

<figure class="trace">
  <svg viewBox="0 -2 {n - 1} {H + 4}" preserveAspectRatio="none" role="img" aria-label={label}>
    {#each bands as b, i (i)}
      <rect
        x={b.from}
        y="-2"
        width={Math.max(1, b.to - b.from)}
        height={H + 4}
        class="band"
        class:odd={i % 2 === 1}
      />
    {/each}
    <path d={area} class="voice" />
    {#if fit.length === 0}<path d={top} class="top" />{/if}
    {#each runs as r, i (i)}<path d={r.d} class="fit {r.kind}" />{/each}
    {#if taughtPath}<path d={taughtPath} class="taught" />{/if}
  </svg>
  {#if bands.length}
    <div class="names">
      {#each bands as b, i (i)}
        <span style="left: {((b.from + b.to) / 2 / (n - 1)) * 100}%">{b.text}</span>
      {/each}
    </div>
  {/if}
</figure>

<style>
  .trace {
    margin: 0;
  }
  svg {
    display: block;
    width: 100%;
    height: 96px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
  }
  .band {
    fill: var(--bg);
    opacity: 0.35;
  }
  .band.odd {
    opacity: 0.6;
  }
  .voice {
    fill: var(--muted);
    opacity: 0.25;
  }
  .fit {
    fill: none;
    stroke-width: 2.5;
    vector-effect: non-scaling-stroke;
    stroke-linejoin: round;
  }
  .fit.good {
    stroke: var(--good);
  }
  .fit.fair {
    stroke: var(--accent);
  }
  .fit.poor {
    stroke: var(--warn);
  }
  .top {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
    stroke-linejoin: round;
  }
  .taught {
    fill: none;
    stroke: var(--text);
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
    vector-effect: non-scaling-stroke;
    opacity: 0.8;
  }
  .names {
    position: relative;
    height: 20px;
    color: var(--muted);
    font-size: 13px;
  }
  .names span {
    position: absolute;
    top: 2px;
    transform: translateX(-50%);
    white-space: nowrap;
  }
</style>
