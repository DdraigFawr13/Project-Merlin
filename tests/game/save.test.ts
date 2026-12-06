import { describe, expect, it } from 'vitest';
import { newProgress, recordPractice } from '../../src/game/progress.ts';
import {
  SAVE_KEY,
  SAVE_VERSION,
  SET_ASIDE_KEY,
  freshSave,
  loadSave,
  parseSave,
  setAsideAndStartFresh,
  upgrades,
  writeSave,
} from '../../src/game/save.ts';
import type { SaveStore } from '../../src/game/save.ts';

const memory = (init: Record<string, string> = {}): SaveStore & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

describe('save', () => {
  it('round-trips the sheet and the dusk setting with its version', () => {
    const store = memory();
    const save = { ...freshSave(), progress: recordPractice(newProgress(), 88, 'sound') };
    save.dusk = { kind: 'time', minutes: 1080 };
    writeSave(store, save);
    expect(JSON.parse(store.data[SAVE_KEY]).version).toBe(SAVE_VERSION);
    const loaded = loadSave(store);
    expect(loaded).toEqual({ ok: true, save, upgradedFrom: null });
  });

  it('starts fresh when there is no save', () => {
    expect(parseSave(null)).toEqual({ ok: true, save: freshSave(), upgradedFrom: null });
  });

  it('refuses damaged, versionless and newer saves', () => {
    expect(parseSave('{not json')).toMatchObject({ ok: false, problem: /not JSON/ });
    expect(parseSave('{"progress":{}}')).toMatchObject({ ok: false, problem: /no version/ });
    expect(parseSave(JSON.stringify({ ...freshSave(), version: SAVE_VERSION + 1 }))).toMatchObject({
      ok: false,
      problem: /newer version/,
    });
    const bad = freshSave();
    bad.progress.recent = [140];
    expect(parseSave(JSON.stringify(bad))).toMatchObject({ ok: false, problem: /rune grades/ });
  });

  it('upgrades an older save through the upgrade chain', () => {
    // A made-up version 0 that kept XP under another name, to prove the chain runs on load.
    const v0 = { version: 0, exp: 12, progress: newProgress(), dusk: null };
    upgrades[0] = (old) => ({ ...old, version: 1, progress: { ...(old.progress as object), xp: old.exp } });
    try {
      const loaded = parseSave(JSON.stringify(v0));
      expect(loaded.ok && loaded.save.progress.xp).toBe(12);
      expect(loaded.ok && loaded.upgradedFrom).toBe(0);
    } finally {
      delete upgrades[0];
    }
    expect(parseSave(JSON.stringify(v0))).toMatchObject({ ok: false, problem: /no upgrade/ });
  });

  it('sets an unreadable save aside before starting fresh', () => {
    const store = memory({ [SAVE_KEY]: '{damaged' });
    expect(loadSave(store).ok).toBe(false);
    const fresh = setAsideAndStartFresh(store);
    expect(store.data[SET_ASIDE_KEY]).toBe('{damaged');
    expect(loadSave(store)).toEqual({ ok: true, save: fresh, upgradedFrom: null });
  });
});
