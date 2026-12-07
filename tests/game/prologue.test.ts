import { describe, expect, it } from 'vitest';
import { defaultRuneSet as set } from '../../src/engine/runes/index.ts';
import type { RuneTemplate } from '../../src/engine/runes/index.ts';
import {
  castContext,
  castSpell,
  fightTurn,
  knowledgeAt,
  nextMove,
  parsePrologue,
  prologue,
  readRune,
  sceneCastSucceeds,
  startFight,
} from '../../src/game/prologue.ts';
import type { CastStep, FightState, TracedRune } from '../../src/game/prologue.ts';
import { draw } from '../runes/synth.ts';

const rune = (word: string): RuneTemplate => {
  const t = set.runes.find((r) => r.word === word);
  if (!t) throw new Error(word);
  return t;
};
const mid = (t: RuneTemplate) => (t.durationMs[0] + t.durationMs[1]) / 2;
/** A clean built trace of a rune, read by the real reader. */
const traced = (word: string): TracedRune => {
  const t = rune(word);
  const r = readRune(draw(t.strokes, { durationMs: mid(t) }));
  if (!r.rune) throw new Error(`${word} unreadable`);
  return r.rune;
};
const fightScene = prologue.scenes.length - 1;
const fightCtx = castContext(knowledgeAt(prologue, fightScene), prologue.enemy.affinity);

describe('prologue data', () => {
  it('has three scenes ending in the Ash Wraith fight', () => {
    expect(prologue.scenes.map((s) => s.step.kind)).toEqual(['cast', 'cast', 'fight']);
    expect(prologue.enemy.name).toBe('Ash Wraith');
  });

  it('teaches Aqua fully and Unda and Magna partly by the fight', () => {
    expect(knowledgeAt(prologue, 0)).toEqual({ known: ['ignis', 'lux', 'sphaera'], partlyKnown: [] });
    const k = knowledgeAt(prologue, fightScene);
    expect(k.known.sort()).toEqual(['aqua', 'ignis', 'lux', 'sphaera']);
    expect(k.partlyKnown.sort()).toEqual(['magna', 'unda']);
  });

  it('refuses a word that is not in the lexicon', () => {
    const bad = structuredClone(prologue);
    bad.enemy.affinity = { ventus: 2 };
    expect(() => parsePrologue(bad, new Set(['ignis']))).toThrow(/not in the lexicon/);
  });
});

describe('casting a spell rune by rune', () => {
  it('asks for a retrace when a rune is unreadable', () => {
    const r = readRune(draw(rune('ignis').strokes, { scale: 0.1 }));
    expect(r.rune).toBeNull();
    expect(r.line?.key).toBe('unreadable');
  });

  it('casts clean Aqua Sphaera at the Wraith twice as hard', () => {
    const o = castSpell([traced('aqua'), traced('sphaera')], fightCtx);
    expect(o.result).toMatchObject({ grade: 100, band: 'strong', fizzled: false, mana: 5 });
    expect(o.result.potency).toBe(10 * 1.25 * 2);
    expect(o.line.key).toBe('clean');
    expect(o.words).toEqual(['aqua', 'sphaera']); // drawn order, for the combined spell circle
  });

  it('names a partly known Magna and its cost, and charges full mana', () => {
    const o = castSpell([traced('aqua'), traced('sphaera'), traced('magna')], fightCtx);
    expect(o.result.grade).toBe(89); // mean 95, weakest 85 makes 90; Magna under 90 keeps it under Strong
    expect(o.result.mana).toBe((2 + 3) * 3);
    expect(o.line.key).toBe('partly-known');
    expect(o.line.text).toContain('Magna');
    expect(o.line.text).toContain('15');
    expect(o.runeIndex).toBe(2);
  });

  it('names bad grammar before any rune fault', () => {
    const o = castSpell([traced('sphaera'), traced('aqua')], fightCtx);
    expect(o.result.fizzleReason).toBe('grammar');
    expect(o.line.key).toBe('grammar');
  });

  it('names the first unknown word in the first scene', () => {
    const o = castSpell([traced('aqua'), traced('sphaera')], castContext(knowledgeAt(prologue, 0)));
    expect(o.result.fizzleReason).toBe('unknown-word');
    expect(o.line.text).toContain('Aqua');
    expect(o.runeIndex).toBe(0);
  });

  it('lights the hearth with fire or light, not water', () => {
    const step = prologue.scenes[0].step as CastStep;
    const ctx = castContext(knowledgeAt(prologue, 0));
    expect(sceneCastSucceeds(step, castSpell([traced('ignis'), traced('sphaera')], ctx).result)).toBe(true);
    expect(sceneCastSucceeds(step, castSpell([traced('lux'), traced('sphaera')], ctx).result)).toBe(true);
    const water = castSpell([traced('aqua'), traced('sphaera')], fightCtx).result;
    expect(sceneCastSucceeds(step, water)).toBe(false);
  });
});

describe('the Ash Wraith fight', () => {
  const aquaSphaera = castSpell([traced('aqua'), traced('sphaera')], fightCtx).result;
  const ignisSphaera = castSpell([traced('ignis'), traced('sphaera')], fightCtx).result;

  it('telegraphs its moves in a fixed round', () => {
    let s = startFight();
    const names: string[] = [];
    for (let i = 0; i < 5; i++) {
      names.push(nextMove(s).name);
      s = { ...s, turn: s.turn + 1 };
    }
    expect(names).toEqual(['Cinder Lash', 'Choking Ash', 'Gather Embers', 'Firestorm', 'Cinder Lash']);
  });

  it('is won by three clean water spells, reading the lore', () => {
    let s = fightTurn(startFight(), { kind: 'cast', result: aquaSphaera });
    expect(s).toMatchObject({ enemyHp: 35, hp: 20, mana: 24 - 5 + 3, outcome: null });
    expect(s.log).toEqual(['Aqua Sphaera strikes the Wraith for 25.', 'Cinder Lash: you take 4.']);
    s = fightTurn(s, { kind: 'cast', result: aquaSphaera });
    expect(s).toMatchObject({ enemyHp: 10, hp: 14, outcome: null });
    s = fightTurn(s, { kind: 'cast', result: aquaSphaera });
    expect(s).toMatchObject({ enemyHp: 0, hp: 14, outcome: 'won' });
  });

  it('is not one-shot by a clean Magna', () => {
    const magna = castSpell([traced('aqua'), traced('sphaera'), traced('magna')], fightCtx).result;
    const s = fightTurn(startFight(), { kind: 'cast', result: magna });
    expect(s.outcome).toBeNull();
    expect(s.mana).toBe(24 - 15 + 3);
  });

  it('does no harm with fire, which feeds it', () => {
    const s = fightTurn(startFight(), { kind: 'cast', result: ignisSphaera });
    expect(s.enemyHp).toBe(prologue.enemy.hp);
    expect(s.log[0]).toMatch(/No harm done/);
  });

  it('refuses a spell the player cannot pay for, without passing the turn', () => {
    const poor: FightState = { ...startFight(), mana: 4 };
    const s = fightTurn(poor, { kind: 'cast', result: aquaSphaera });
    expect(s).toMatchObject({ turn: 0, mana: 4, hp: poor.hp, enemyHp: poor.enemyHp });
    expect(s.log[0]).toMatch(/haven't the mana for Aqua Sphaera/);
  });

  it('gathers mana on a breath, never above the starting pool', () => {
    const s = fightTurn({ ...startFight(), mana: 20 }, { kind: 'breath' });
    expect(s.log[0]).toBe('You steady your breath and gather 4 mana.');
    expect(s.mana).toBe(24);
  });

  it('is lost if the player only waits', () => {
    let s = startFight();
    while (!s.outcome) s = fightTurn(s, { kind: 'breath' });
    expect(s).toMatchObject({ outcome: 'lost', hp: 0, turn: 6 }); // 4 + 6 + 0 + 9 + 4 + 6 >= 24
  });

  // GAME-06: one determinism test. Same traces and actions, same fight.
  it('plays the same fight for the same casts', () => {
    const play = () => {
      const r = castSpell([traced('aqua'), traced('unda')], fightCtx).result;
      let s = startFight();
      s = fightTurn(s, { kind: 'cast', result: r });
      s = fightTurn(s, { kind: 'breath' });
      return fightTurn(s, { kind: 'cast', result: r });
    };
    expect(play()).toEqual(play());
  });
});

describe('mastery bonus in a spell (P1.S6)', () => {
  it('raises only potency, and hands back each rune tracing grade', () => {
    const runes = [traced('aqua'), traced('sphaera')];
    const plain = castSpell(runes, fightCtx);
    const bonus = castSpell(runes, fightCtx, (s) => (s.element === 'aqua' ? 0.1 : 0));
    expect(bonus.result.grade).toBe(plain.result.grade);
    expect(bonus.result.mana).toBe(plain.result.mana);
    expect(bonus.result.potency).toBeCloseTo(plain.result.potency * 1.1);
    expect(plain.runeGrades).toEqual(runes.map((r) => r.reading.cast!.grade));
  });
});
