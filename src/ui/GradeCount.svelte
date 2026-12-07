<script lang="ts">
  // The cast moment's number (P5.S3, D-023): the grade counts up from 0 in about half a second,
  // and the cast's tone and buzz play once as it appears. Reduced motion shows the number at once.
  // Text only, so the parent's own styles (.num) still apply.
  import { onMount } from 'svelte';
  import type { Band } from '../engine/casting/index.ts';
  import { castFeel } from './feel.ts';
  import { settings } from './settings.svelte.ts';

  let { grade, band, feel = true }: { grade: number; band: Band; feel?: boolean } = $props();

  let shown = $state(0);
  onMount(() => {
    if (feel) castFeel(band);
    if (settings.motionOff) {
      shown = grade;
      return;
    }
    const begin = performance.now();
    const ms = 520;
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - begin) / ms);
      shown = Math.round(grade * (1 - (1 - k) ** 3));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  });
</script>

{shown}
