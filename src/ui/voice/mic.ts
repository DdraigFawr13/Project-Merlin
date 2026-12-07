// The microphone, at the edge (P4.S1). Asked for only when the player taps to speak; the sound
// stays in memory for one cast or one take and is never stored or sent (the page's
// Content-Security-Policy allows no outside connection at all). The mic is released after each take.
import type { Recording } from '../../engine/voice/index.ts';

export interface Mic {
  /** Stop listening; resolves with the take. */
  stop(): Promise<Recording>;
}

export type MicError = 'unsupported' | 'denied' | 'failed';

/** Start listening. `onLevel` gets the loudness of each block in dB (about every 3 to 10 ms). */
export async function listen(onLevel: (db: number) => void): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined')
    throw new Error('unsupported');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (e) {
    throw new Error((e as DOMException)?.name === 'NotAllowedError' ? 'denied' : 'failed');
  }
  const release = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const ctx = new AudioContext();
    // From public/, as a file of the app's own: the page's CSP allows no inline (data:) script.
    await ctx.audioWorklet.addModule(new URL('capture.worklet.js', document.baseURI).href);
    const source = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'magus-capture');
    const chunks: Float32Array[] = [];
    node.port.onmessage = (e: MessageEvent<Float32Array>) => {
      const c = e.data;
      chunks.push(c);
      let s = 0;
      for (let i = 0; i < c.length; i++) s += c[i] * c[i];
      onLevel(10 * Math.log10(s / c.length + 1e-10));
    };
    // Some browsers only run a node that leads to the speakers, so lead it there silenced.
    const mute = ctx.createGain();
    mute.gain.value = 0;
    source.connect(node).connect(mute).connect(ctx.destination);
    if (ctx.state === 'suspended') await ctx.resume();
    return {
      async stop() {
        source.disconnect();
        node.port.onmessage = null;
        release();
        const rate = ctx.sampleRate;
        await ctx.close();
        const n = chunks.reduce((t, c) => t + c.length, 0);
        const samples = new Float32Array(n);
        let at = 0;
        for (const c of chunks) {
          samples.set(c, at);
          at += c.length;
        }
        return { samples, rate };
      },
    };
  } catch {
    release();
    throw new Error('failed');
  }
}
