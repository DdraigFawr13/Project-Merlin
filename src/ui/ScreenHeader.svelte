<script lang="ts">
  // One header for every screen (P5.S2, D-023): Back on the left, where you are on the right, then
  // the screen's title. Screens pass their own title; nothing here knows about the game.
  let {
    onback,
    title,
    where = '',
    backLabel = 'Back to the title screen',
  }: { onback: () => void; title: string; where?: string; backLabel?: string } = $props();
</script>

<header>
  <div class="bar">
    <button type="button" class="back" onclick={onback} aria-label={backLabel}>‹ Back</button>
    {#if where}<p class="where">{where}</p>{/if}
  </div>
  <h1>{title}</h1>
</header>

<style>
  header {
    display: grid;
    gap: 2px;
  }
  .bar {
    display: flex;
    align-items: center;
    min-height: 44px;
  }
  .back {
    min-height: 44px;
    margin-left: -10px;
    padding: 0 10px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--accent);
    font: inherit;
  }
  .back:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .where {
    margin: 0 0 0 auto;
    color: var(--muted);
    font-size: 14px;
  }
  h1 {
    margin: 0;
    font: 600 30px/1.1 var(--serif);
    color: var(--text);
  }
</style>
