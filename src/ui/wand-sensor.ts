// The phone's orientation for Practice wand (P4.S2). iOS asks the player first, and only from a
// tap, so "Ready wand" both asks and starts listening (CONCEPT "Mode notes"). Samples stay on the
// phone; nothing is sent anywhere. Phones or browsers that give no orientation fall back to dragging.
// Orientation angles, not gyroscope rates: platforms report them the same way, and they do not
// drift (fixed after Morgan's first swing on a Pixel).
import type { OrientationSample } from '../engine/wand/index.ts';

export type WandMode = 'motion' | 'drag' | 'denied';

type Asking = { requestPermission?: () => Promise<'granted' | 'denied'> };

export function createWandSensor(onSample: () => void) {
  let recording: OrientationSample[] | null = null;
  let latest: OrientationSample | null = null;

  function handle(e: DeviceOrientationEvent) {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    latest = { t: e.timeStamp, alpha: e.alpha, beta: e.beta, gamma: e.gamma };
    if (recording) recording.push(latest);
    onSample();
  }

  return {
    /** Call from a tap. Resolves to motion when orientation arrives within a second. */
    async ready(): Promise<WandMode> {
      if (typeof DeviceOrientationEvent === 'undefined') return 'drag';
      const ask = (DeviceOrientationEvent as unknown as Asking).requestPermission;
      if (typeof ask === 'function') {
        const answer = await ask().catch(() => 'denied' as const);
        if (answer !== 'granted') return 'denied';
      }
      addEventListener('deviceorientation', handle);
      await new Promise((r) => setTimeout(r, 1000));
      if (latest) return 'motion';
      removeEventListener('deviceorientation', handle);
      return 'drag';
    },
    start() {
      recording = latest ? [latest] : [];
    },
    recording(): boolean {
      return recording !== null;
    },
    /** The samples of the swing so far. */
    peek(): OrientationSample[] {
      return recording ?? [];
    },
    /** The newest sample, swinging or not. */
    now(): OrientationSample | null {
      return latest;
    },
    stop(): OrientationSample[] {
      const out = recording ?? [];
      recording = null;
      return out;
    },
    close() {
      removeEventListener('deviceorientation', handle);
    },
  };
}
