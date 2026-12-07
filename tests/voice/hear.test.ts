import { describe, expect, it } from 'vitest';
import { defaultLexicon, resolveCast } from '../../src/engine/casting/index.ts';
import {
  compareTakes,
  defaultVoiceSet as set,
  hear,
  learn,
  parseVoiceSet,
} from '../../src/engine/voice/index.ts';
import type { VoicePrint } from '../../src/engine/voice/index.ts';
import { speak } from '../../src/game/voice.ts';
import { say, WORDS } from './synth.ts';

// Built voices, not real speech (VER-07): these prove the pipeline splits, reads and grades.
// Numbers are tuned on Morgan's play.
function teach(words = Object.keys(WORDS)): VoicePrint[] {
  return words.map((w) => {
    const l = learn(
      w,
      [say([w], { seed: 11, pitch: 118 }), say([w], { seed: 12, pitch: 124, pace: 1.08 })],
      set,
    );
    if (!l.ok) throw new Error(`no print for ${w}`);
    return l.print;
  });
}
const prints = teach();
const codes = (h: ReturnType<typeof hear>) => h.cast.flatMap((c) => (c.faults ?? []).map((f) => f.code));

describe('learn', () => {
  it('makes a print from two takes, with the take-to-take difference as its baseline', () => {
    for (const p of prints) {
      expect(p.takes).toHaveLength(2);
      expect(p.baseline).toBeGreaterThan(0);
    }
  });

  it('refuses a silent take', () => {
    const quiet = { samples: new Float32Array(16000), rate: 16000 };
    expect(learn('ignis', [say(['ignis']), quiet], set)).toEqual({ ok: false, problem: 'silent', take: 1 });
  });
});

describe('hear', () => {
  it('reads a spell spoken with short pauses, word by word, with nothing lost', () => {
    const h = hear(say(['ignis', 'sphaera', 'magna'], { seed: 3, pitch: 121 }), prints, set);
    expect(h.problem).toBeNull();
    expect(h.cast.map((c) => c.word)).toEqual(['ignis', 'sphaera', 'magna']);
    expect(h.cast.every((c) => c.grade === 100)).toBe(true);
  });

  it('splits words run together with no pause', () => {
    const h = hear(
      say(['ignis', 'sphaera', 'magna'], { seed: 4, pitch: 115 }, { gapsMs: [0, 0] }),
      prints,
      set,
    );
    expect(h.cast.map((c) => c.word)).toEqual(['ignis', 'sphaera', 'magna']);
  });

  it('reads every word as itself', () => {
    for (const w of Object.keys(WORDS)) {
      const h = hear(say([w], { seed: 20, pitch: 126 }), prints, set);
      expect(h.cast.map((c) => c.word)).toEqual([w]);
    }
  });

  it('gives the same result for the same sound (GAME-01)', () => {
    const rec = say(['aqua', 'unda'], { seed: 5 });
    expect(hear(rec, prints, set)).toEqual(hear(rec, prints, set));
  });

  it('marks a rushed spell, a long pause and a cut-off last word', () => {
    expect(codes(hear(say(['lux', 'murus'], { seed: 6, pace: 0.55 }), prints, set))).toContain(
      'voice-rushed',
    );
    expect(codes(hear(say(['lux', 'murus'], { seed: 6, pace: 1.9 }), prints, set))).toContain(
      'voice-dragged',
    );
    const paused = hear(say(['ignis', 'sphaera'], { seed: 7 }, { gapsMs: [900] }), prints, set);
    expect(paused.cast[1].faults?.map((f) => f.code)).toEqual(['voice-hesitation']);
    const cut = hear(say(['ignis', 'sphaera'], { seed: 8 }, { cutLastMs: 60 }), prints, set);
    expect(cut.cast[1].faults?.map((f) => f.code)).toContain('voice-cut-off');
    expect(cut.cast[0].faults).toEqual([]);
  });

  it('costs clarity, naming a syllable, for a word said a little differently', () => {
    const h = hear(say(['ignis', 'sphaera'], { seed: 9, shift: 1.1 }), prints, set);
    const f = h.cast[0].faults?.find((x) => x.code === 'voice-clarity');
    expect(f?.cost).toBeGreaterThan(0);
    expect(f?.segment).toBeGreaterThanOrEqual(0);
  });

  it('does not hear a word said too differently, or one never taught', () => {
    expect(hear(say(['ignis', 'sphaera'], { seed: 9, shift: 1.3 }), prints, set).problem).toBe('unclear');
    const noUnda = teach(Object.keys(WORDS).filter((w) => w !== 'unda'));
    const h = hear(say(['aqua', 'unda'], { seed: 5 }), noUnda, set);
    expect(h.problem).toBe('unclear');
    expect(h.unclearIndex).toBe(1);
  });

  it('hears nothing in silence, and needs prints', () => {
    const quiet = { samples: new Float32Array(32000), rate: 16000 };
    expect(hear(quiet, prints, set).problem).toBe('silent');
    expect(hear(say(['ignis']), [], set).problem).toBe('no-prints');
  });

  it('works at the phone sample rate too', () => {
    const at16 = say(['ignis', 'sphaera'], { seed: 3 });
    const up = new Float32Array(at16.samples.length * 3); // 48 kHz by repeating samples
    for (let i = 0; i < up.length; i++) up[i] = at16.samples[Math.floor(i / 3)];
    const p48 = (['ignis', 'sphaera'] as const).map((w) => {
      const t = [say([w], { seed: 11 }), say([w], { seed: 12, pitch: 124 })].map((r) => {
        const s = new Float32Array(r.samples.length * 3);
        for (let i = 0; i < s.length; i++) s[i] = r.samples[Math.floor(i / 3)];
        return { samples: s, rate: 48000 };
      });
      const l = learn(w, t, set);
      if (!l.ok) throw new Error('silent');
      return l.print;
    });
    expect(hear({ samples: up, rate: 48000 }, p48, set).cast.map((c) => c.word)).toEqual([
      'ignis',
      'sphaera',
    ]);
  });
});

describe('a spoken cast goes through the one grammar (D-020)', () => {
  it('casts Ignis Sphaera Magna with Maren calling it clean', () => {
    const r = speak(say(['ignis', 'sphaera', 'magna'], { seed: 3, pitch: 121 }), prints);
    expect(r.result?.spell?.name).toBe('Ignis Sphaera Magna');
    expect(r.result?.band).toBe('strong');
    expect(r.line.key).toBe('voice-clean');
    expect(r.line.text).toContain('Ignis Sphaera Magna');
  });

  it('words out of order cost spell-order and Maren names it', () => {
    const r = speak(say(['sphaera', 'ignis'], { seed: 10 }), prints);
    expect(r.result?.spell?.name).toBe('Ignis Sphaera');
    expect(r.result?.primaryFault?.code).toBe('spell-order');
    expect(r.line.key).toBe('spell-order');
  });

  it('a form alone is no spell', () => {
    const r = speak(say(['sphaera'], { seed: 10 }), prints);
    expect(r.result?.fizzleReason).toBe('grammar');
    expect(r.line.key).toBe('grammar');
  });

  it('names the syllable that drifted', () => {
    const r = speak(say(['ignis', 'sphaera'], { seed: 9, shift: 1.1 }), prints);
    expect(r.line.key).toBe('voice-clarity');
    expect(r.line.text).toMatch(/"(ig|nis|sphae|ra)"/);
    expect(r.line.text).not.toMatch(/\{\w+\}/);
  });

  it('Maren asks which word she could not make out', () => {
    expect(speak(say(['ignis', 'sphaera'], { seed: 9, shift: 1.3 }), prints).line.key).toBe('voice-unclear');
    expect(speak(say(['ignis']), []).line.key).toBe('voice-no-prints');
  });

  it('every voice word is in the lexicon', () => {
    for (const w of set.words) expect(defaultLexicon.words.has(w.id)).toBe(true);
    expect(
      resolveCast(
        {
          words: [
            { word: 'ignis', grade: 100 },
            { word: 'sphaera', grade: 100 },
          ],
        },
        defaultLexicon,
      ).band,
    ).toBe('strong');
  });
});

describe('voice data', () => {
  it('refuses a missing number or syllables', () => {
    const raw = JSON.parse(JSON.stringify(set));
    expect(() => parseVoiceSet({ ...raw, hopMs: undefined })).toThrow(/hopMs/);
    expect(() => parseVoiceSet({ ...raw, clarity: { ...raw.clarity, max: -1 } })).toThrow(/clarity.max/);
    expect(() => parseVoiceSet({ ...raw, words: [{ id: 'ignis', say: 'IG-nis', syllables: [] }] })).toThrow(
      /syllables/,
    );
  });
});

describe('voice over time (P4.S3)', () => {
  it('lays each heard word over the take it matched, frame by frame', () => {
    const h = hear(say(['ignis', 'sphaera', 'magna'], { seed: 3, pitch: 121 }), prints, set);
    expect(h.view).not.toBeNull();
    expect(h.level.length).toBeGreaterThan(h.view![1]);
    for (const w of h.words) {
      const frames = w.to - w.from + 1;
      expect(w.trace.level).toHaveLength(frames);
      expect(w.trace.taught).toHaveLength(frames);
      expect(w.trace.fit).toHaveLength(frames);
      expect(w.trace.taught.every((v) => typeof v === 'number')).toBe(true);
      expect(w.syllables.map((x) => x.text)).toEqual(set.words.find((x) => x.id === w.word)!.syllables);
    }
  });

  it('scores syllables on the clarity scale and names the worst one as the fault', () => {
    const clean = hear(say(['ignis', 'sphaera'], { seed: 3 }), prints, set);
    expect(clean.words.flatMap((w) => w.syllables).every((x) => x.score === 100)).toBe(true);
    const off = hear(say(['ignis', 'sphaera'], { seed: 9, shift: 1.1 }), prints, set);
    const w = off.words[0];
    const lowest = Math.min(...w.syllables.map((x) => x.score));
    expect(lowest).toBeLessThan(100);
    expect(w.syllables[w.worstSyllable].score).toBe(lowest);
  });

  it("shows how a word's two takes match, and says none for a print without levels", () => {
    const m = compareTakes(prints[0], prints, set);
    expect(m).not.toBeNull();
    expect(m!.trace.level).toHaveLength(prints[0].takes[0].length);
    expect(m!.score).toBeGreaterThan(80);
    const { levels: _, ...old } = prints[0];
    expect(compareTakes(old, prints, set)).toBeNull();
    expect(
      hear(
        say(['ignis', 'sphaera'], { seed: 3 }),
        prints.map(({ levels: _l, ...p }) => p),
        set,
      ).words[0].trace.taught[0],
    ).toBeNull();
  });

  it('draws the voice even when nothing could be heard as words', () => {
    const h = hear(say(['ignis', 'sphaera'], { seed: 9, shift: 1.3 }), prints, set);
    expect(h.problem).toBe('unclear');
    expect(h.view).not.toBeNull();
  });
});
