import { afterEach, describe, expect, it, vi } from 'vitest';
import { castFeel } from '../../src/ui/feel.ts';
import { settings } from '../../src/ui/settings.svelte.ts';

describe('castFeel', () => {
  afterEach(() => {
    settings.set('vibrate', true);
    settings.set('sound', true);
    vi.unstubAllGlobals();
  });

  it('buzzes by band where the browser can, and not when Vibration is off', () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    settings.set('sound', false);
    castFeel('strong');
    castFeel('fizzle');
    expect(vibrate.mock.calls).toEqual([[[18, 50, 18]], [[40]]]);
    settings.set('vibrate', false);
    castFeel('sound');
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it('never throws without audio or vibration support', () => {
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('AudioContext', undefined);
    expect(() => castFeel('weak')).not.toThrow();
  });
});
