// Where Continue takes the player (P5.S2, D-023): the first Prologue scene not yet finished.
// Scenes are finished when their quest id ("prologue:<scene id>") is on the sheet, the same ids
// the Prologue records. Pure: the title screen passes the ids and the sheet's quest list.

export interface Resume {
  /** begin: nothing finished; continue: some finished; again: every scene finished. */
  kind: 'begin' | 'continue' | 'again';
  /** The scene to open, counted from 0. */
  index: number;
}

export function resumePoint(sceneIds: readonly string[], quests: readonly string[]): Resume {
  const done = new Set(quests);
  const index = sceneIds.findIndex((id) => !done.has(`prologue:${id}`));
  if (index === -1) return { kind: 'again', index: 0 };
  return { kind: index === 0 ? 'begin' : 'continue', index };
}
