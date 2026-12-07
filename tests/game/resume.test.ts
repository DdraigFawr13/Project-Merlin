import { describe, expect, it } from 'vitest';
import { resumePoint } from '../../src/game/resume.ts';
import { prologue } from '../../src/game/prologue.ts';

const ids = prologue.scenes.map((s) => s.id);

describe('resumePoint', () => {
  it('begins at the first scene on a fresh sheet', () => {
    expect(resumePoint(ids, [])).toEqual({ kind: 'begin', index: 0 });
  });
  it('continues at the first scene not yet finished', () => {
    expect(resumePoint(ids, [`prologue:${ids[0]}`])).toEqual({ kind: 'continue', index: 1 });
  });
  it('offers the Prologue again from the start once every scene is finished', () => {
    expect(
      resumePoint(
        ids,
        ids.map((id) => `prologue:${id}`),
      ),
    ).toEqual({ kind: 'again', index: 0 });
  });
});
