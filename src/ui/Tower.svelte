<script lang="ts">
  // The tower (P6.S1, D-024): the Ember Archive drawn with a window per room, lit once rebuilt;
  // ember dust; and each room's card. The Library opens the spell book. Rebuild rules live in
  // src/game/tower.ts; this screen shows the result of each tap (GAME-02).
  import { isKnown, roomState, towerRules } from '../game/tower.ts';
  import type { Rebuilt, RoomState } from '../game/tower.ts';
  import ScreenHeader from './ScreenHeader.svelte';
  import ChoreCast from './ChoreCast.svelte';
  import CreatureFight from './CreatureFight.svelte';
  import Lesson from './Lesson.svelte';
  import { askFor, choresFor, creatureOf, doneOn } from '../game/chores.ts';
  import SpellBook from './SpellBook.svelte';
  import TowerPicture from './TowerPicture.svelte';
  import { sheet } from './sheet.svelte.ts';

  let { onback }: { onback: () => void } = $props();

  const rooms = towerRules.rooms;
  const tower = $derived(sheet.tower);
  let picked: string | null = $state(null);
  let book = $state(false);
  /** The word whose lesson is open, if any. */
  let lessonWord: string | null = $state(null);
  const lesson = $derived(towerRules.lessons.find((l) => l.word === lessonWord) ?? null);
  /** Today's chores, rolled from the local day; read again on return from a chore. */
  const day = sheet.today();
  const chores = $derived(choresFor(day, tower));
  const done = $derived(doneOn(tower, day));
  let choreId: string | null = $state(null);
  const chore = $derived(chores.find((c) => c.id === choreId) ?? null);
  const name = (word: string) => word[0].toUpperCase() + word.slice(1);
  let refused: { id: string; why: Exclude<Rebuilt, { ok: true }>['why'] } | null = $state(null);
  let fresh: string | null = $state(null);

  const stateLabel: Record<RoomState, string> = {
    built: 'Rebuilt',
    next: 'Next to rebuild',
    later: 'Ruined',
  };
  const whyText: Record<Exclude<Rebuilt, { ok: true }>['why'], string> = {
    dust: 'not enough ember dust yet',
    order: 'the room before it comes first',
    built: 'it is already rebuilt',
    unknown: 'there is no such room',
  };
  const before = (i: number) => rooms[i - 1]?.name ?? '';

  function pick(id: string) {
    picked = id;
    document.getElementById(`room-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function rebuild(id: string) {
    const r = sheet.rebuild(id);
    refused = r.ok ? null : { id, why: r.why };
    fresh = r.ok ? id : null;
  }
</script>

{#if chore}
  <main class="screen">
    <ScreenHeader
      onback={() => (choreId = null)}
      backLabel="Back to the tower"
      title={chore.title}
      where="Today's chore"
    />
    {#if creatureOf(chore)}
      <CreatureFight {chore} creature={creatureOf(chore)!} ondone={() => (choreId = null)} />
    {:else}
      <ChoreCast {chore} ondone={() => (choreId = null)} />
    {/if}
  </main>
{:else if lesson}
  <main class="screen">
    <ScreenHeader
      onback={() => (lessonWord = null)}
      backLabel="Back to the tower"
      title="Learn {name(lesson.word)}"
      where="Library"
    />
    <Lesson
      {lesson}
      onbook={() => {
        lessonWord = null;
        book = true;
      }}
    />
  </main>
{:else if book}
  <main class="screen">
    <ScreenHeader
      onback={() => (book = false)}
      backLabel="Back to the tower"
      title="Spell book"
      where="Library"
    />
    <SpellBook />
  </main>
{:else}
  <main class="screen">
    <ScreenHeader {onback} title="The tower" where="Ember dust: {tower.dust}" />
    <TowerPicture {rooms} {tower} {picked} onpick={pick} />
    <p class="lede">
      The Ember Archive, room by room. Quests and chores bring ember dust; spend it to rebuild.
    </p>

    <section class="chores" aria-labelledby="chores-h">
      <div class="head">
        <h2 id="chores-h">Today's chores</h2>
        <span class="count">{done.length} of {chores.length} done</span>
      </div>
      <ul>
        {#each chores as c (c.id)}
          <li>
            <button
              type="button"
              class="chore"
              class:done={done.includes(c.id)}
              onclick={() => (choreId = c.id)}
            >
              <span class="tick" aria-hidden="true">{done.includes(c.id) ? '✓' : ''}</span>
              <span class="what">
                <span class="title">{c.title}</span>
                <span class="ask">{done.includes(c.id) ? 'Done today' : askFor(c)}</span>
              </span>
            </button>
          </li>
        {/each}
      </ul>
      <p class="holds">New chores each day. A missed day costs nothing.</p>
    </section>

    <ul class="rooms">
      {#each rooms as room, i (room.id)}
        {@const state = roomState(tower, room.id)}
        <li id="room-{room.id}" class="room {state}" class:picked={picked === room.id}>
          <div class="head">
            <h2>{room.name}</h2>
            <span class="chip {state}">{stateLabel[state]}</span>
          </div>
          <p class="scene">{state === 'built' ? room.lit : room.dark}</p>
          <p class="holds">{room.holds}</p>
          {#if room.id === 'library' && state === 'built'}
            <button type="button" class="primary" onclick={() => (book = true)}>Open the spell book</button>
            {#each towerRules.lessons.filter((l) => l.room === room.id && !isKnown(tower, l.word)) as l (l.word)}
              <button type="button" onclick={() => (lessonWord = l.word)}>
                Learn {name(l.word)} with Maren
              </button>
            {/each}
          {:else if state === 'next'}
            <button
              type="button"
              class="primary"
              onclick={() => rebuild(room.id)}
              disabled={tower.dust < room.cost}
            >
              Rebuild for {room.cost} ember dust
            </button>
            {#if tower.dust < room.cost}
              <p class="note">
                You have {tower.dust}. Chores and quests bring the other {room.cost - tower.dust}.
              </p>
            {/if}
            {#if refused?.id === room.id}<p class="note" role="alert">
                Not yet: {whyText[refused.why]}.
              </p>{/if}
          {:else if state === 'later'}
            <p class="note">{room.cost} ember dust, after the {before(i)}.</p>
          {:else if fresh === room.id}
            <p class="note done" role="status">Rebuilt. Its window is lit.</p>
          {:else}
            <p class="note">Nothing waits here yet.</p>
          {/if}
        </li>
      {/each}
    </ul>
  </main>
{/if}

<style>
  .lede {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
  .rooms {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 10px;
  }
  .chores {
    display: grid;
    gap: 8px;
  }
  .chores ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .count {
    font-size: 14px;
    color: var(--muted);
  }
  .chore {
    width: 100%;
    margin: 0;
    display: grid;
    grid-template-columns: 28px 1fr;
    gap: 10px;
    align-items: center;
    text-align: left;
    padding: 10px 12px;
  }
  .chore .what {
    display: grid;
    gap: 2px;
  }
  .chore .title {
    font: 600 17px var(--serif);
  }
  .chore .ask {
    font-size: 14px;
    color: var(--muted);
  }
  .tick {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1px solid var(--ring);
    display: grid;
    place-items: center;
    font-size: 14px;
    color: var(--bg);
  }
  .chore.done .tick {
    background: var(--good);
    border-color: var(--good);
  }
  .chore.done .title {
    color: var(--muted);
  }
  .room {
    display: grid;
    gap: 6px;
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface);
    scroll-margin: 12px;
  }
  .room.picked {
    border-color: var(--accent);
  }
  .room.later {
    opacity: 0.75;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font: 600 20px var(--serif);
  }
  .room.built h2 {
    color: var(--accent);
  }
  p {
    margin: 0;
  }
  .scene {
    font: 16px/1.4 var(--serif);
  }
  .holds,
  .note {
    font-size: 14px;
    color: var(--muted);
  }
  .note.done {
    color: var(--good);
  }
  .chip {
    font-size: 13px;
    padding: 1px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
    color: var(--muted);
    white-space: nowrap;
  }
  .chip.built {
    color: var(--good);
    border-color: var(--good-line);
  }
  .chip.next {
    color: var(--accent);
    border-color: var(--accent);
  }
  button {
    min-height: 48px;
    padding: 0 16px;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--text);
    font: inherit;
    margin-top: 4px;
  }
  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .primary {
    background: var(--accent-deep);
    border-color: var(--accent);
    font-weight: 600;
  }
  .primary:disabled {
    opacity: 0.5;
    background: var(--surface);
    border-color: var(--line);
  }
</style>
