// The phone's motion sensors for Practice wand (P4.S2). iOS asks the player first, and only from a
// tap, so "Ready wand" both asks and starts listening (CONCEPT "Mode notes"). Samples stay on the
// phone; nothing is sent anywhere. Phones or browsers with no gyroscope fall back to dragging.
import { upFromGravity } from '../engine/wand/index.ts';
import type { MotionSample, Vec3 } from '../engine/wand/index.ts';

export type WandMode = 'motion' | 'drag' | 'denied';

type Asking = { requestPermission?: () => Promise<'granted' | 'denied'> };

export function createWandSensor(onSample: () => void) {
  let gravity: Vec3 = { x: 0, y: 0, z: 0 };
  let recording: MotionSample[] | null = null;
  let up: Vec3 = { x: 0, y: 0, z: 1 };
  let gotRate = false;

  function handle(e: DeviceMotionEvent) {
    const g = e.accelerationIncludingGravity;
    if (g && g.x !== null && g.y !== null && g.z !== null)
      gravity = {
        x: gravity.x * 0.8 + g.x * 0.2,
        y: gravity.y * 0.8 + g.y * 0.2,
        z: gravity.z * 0.8 + g.z * 0.2,
      };
    const r = e.rotationRate;
    if (!r || r.alpha === null || r.beta === null || r.gamma === null) return;
    gotRate = true;
    if (recording) {
      recording.push({ t: e.timeStamp, rate: { alpha: r.alpha, beta: r.beta, gamma: r.gamma } });
      onSample();
    }
  }

  return {
    /** Call from a tap. Resolves to motion when the gyroscope answers within a second. */
    async ready(): Promise<WandMode> {
      if (typeof DeviceMotionEvent === 'undefined') return 'drag';
      const ask = (DeviceMotionEvent as unknown as Asking).requestPermission;
      if (typeof ask === 'function') {
        const answer = await ask().catch(() => 'denied' as const);
        if (answer !== 'granted') return 'denied';
      }
      addEventListener('devicemotion', handle);
      await new Promise((r) => setTimeout(r, 1000));
      if (gotRate) return 'motion';
      removeEventListener('devicemotion', handle);
      return 'drag';
    },
    start() {
      up = gravity.x || gravity.y || gravity.z ? upFromGravity(gravity) : { x: 0, y: 0, z: 1 };
      recording = [];
    },
    /** The samples so far and the up the swing began with. */
    peek(): { samples: MotionSample[]; up: Vec3 } {
      return { samples: recording ?? [], up };
    },
    stop(): { samples: MotionSample[]; up: Vec3 } {
      const out = { samples: recording ?? [], up };
      recording = null;
      return out;
    },
    close() {
      removeEventListener('devicemotion', handle);
    },
  };
}
